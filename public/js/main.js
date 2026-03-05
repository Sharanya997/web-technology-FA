// ===== GLOBAL VARIABLES =====
const API_BASE = '/api';

// ===== DOM ELEMENTS =====
const elements = {
    spinner: document.getElementById('loading-spinner'),
    navMenu: document.getElementById('navMenu'),
    mobileMenu: document.getElementById('mobileMenu'),
    themeToggle: document.getElementById('themeToggle'),
    itemForm: document.getElementById('itemForm'),
    lostItemsGrid: document.getElementById('lostItemsGrid'),
    foundItemsGrid: document.getElementById('foundItemsGrid'),
    modal: document.getElementById('itemModal'),
    modalContent: document.getElementById('modalContent'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage'),
    searchLost: document.getElementById('searchLost'),
    searchFound: document.getElementById('searchFound'),
    categoryInput: document.getElementById('category'),
    tabLost: document.getElementById('tabLost'),
    tabFound: document.getElementById('tabFound'),
    statLost: document.getElementById('statLost'),
    statFound: document.getElementById('statFound'),
    statResolved: document.getElementById('statResolved'),
    totalItems: document.getElementById('totalItems'),
    activeItems: document.getElementById('activeItems'),
    claimedItems: document.getElementById('claimedItems'),
    resolvedItems: document.getElementById('resolvedItems')
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded - initializing app');
    initializeApp();
});

function initializeApp() {
    // Hide spinner after 1 second
    setTimeout(function() {
        if (elements.spinner) elements.spinner.classList.add('hide');
    }, 1000);

    // Initialize AOS animations
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 1000,
            once: true,
            offset: 100
        });
    }

    // Set max date for date input
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('date');
    if (dateInput) dateInput.max = today;

    // Load initial data
    loadItems();
    loadStatistics();

    // Setup all event listeners
    setupEventListeners();
    
    console.log('App initialized');
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    console.log('Setting up event listeners');
    
    // Mobile menu
    if (elements.mobileMenu) {
        elements.mobileMenu.addEventListener('click', toggleMobileMenu);
    }

    // Theme toggle
    if (elements.themeToggle) {
        elements.themeToggle.addEventListener('click', toggleTheme);
    }

    // Navigation scroll effect
    window.addEventListener('scroll', handleScroll);

    // Form submission
    if (elements.itemForm) {
        elements.itemForm.addEventListener('submit', handleFormSubmit);
    }

    // TAB SWITCHING - DIRECT CLICK HANDLERS
    if (elements.tabLost) {
        // Remove any existing event listeners by cloning and replacing
        const newTabLost = elements.tabLost.cloneNode(true);
        elements.tabLost.parentNode.replaceChild(newTabLost, elements.tabLost);
        elements.tabLost = document.getElementById('tabLost');
        
        // Add new click listener
        elements.tabLost.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Lost tab clicked');
            switchTab('lost');
        });
    }
    
    if (elements.tabFound) {
        // Remove any existing event listeners by cloning and replacing
        const newTabFound = elements.tabFound.cloneNode(true);
        elements.tabFound.parentNode.replaceChild(newTabFound, elements.tabFound);
        elements.tabFound = document.getElementById('tabFound');
        
        // Add new click listener
        elements.tabFound.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Found tab clicked');
            switchTab('found');
        });
    }

    // Search functionality
    if (elements.searchLost) {
        elements.searchLost.addEventListener('input', debounce(function() {
            filterItems('lost');
        }, 300));
    }
    if (elements.searchFound) {
        elements.searchFound.addEventListener('input', debounce(function() {
            filterItems('found');
        }, 300));
    }

    // Close modal
    const closeBtn = document.querySelector('.close-modal');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }
    
    window.addEventListener('click', function(e) {
        if (e.target === elements.modal) closeModal();
    });

    // Close mobile menu when clicking a link
    document.querySelectorAll('.nav-link').forEach(function(link) {
        link.addEventListener('click', function() {
            if (elements.navMenu) elements.navMenu.classList.remove('active');
        });
    });

    // Report buttons in items sections
    document.querySelectorAll('[onclick*="tabLost"]').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            window.location.hash = '#report';
            setTimeout(function() {
                switchTab('lost');
            }, 100);
        });
    });
    
    document.querySelectorAll('[onclick*="tabFound"]').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            window.location.hash = '#report';
            setTimeout(function() {
                switchTab('found');
            }, 100);
        });
    });
    
    console.log('Event listeners setup complete');
}

// ===== TAB SWITCHING - FIXED VERSION =====
function switchTab(category) {
    console.log('Switching tab to:', category);
    
    // Update tab buttons
    if (elements.tabLost && elements.tabFound) {
        if (category === 'lost') {
            elements.tabLost.classList.add('active');
            elements.tabFound.classList.remove('active');
            console.log('Lost tab activated');
        } else {
            elements.tabFound.classList.add('active');
            elements.tabLost.classList.remove('active');
            console.log('Found tab activated');
        }
    }
    
    // Update hidden input
    if (elements.categoryInput) {
        elements.categoryInput.value = category;
        console.log('Category input set to:', category);
    } else {
        console.error('Category input not found');
    }
}

// ===== FORM HANDLING =====
async function handleFormSubmit(e) {
    e.preventDefault();
    console.log('Form submitted');

    // Get form values
    const title = document.getElementById('title')?.value || '';
    const category = document.getElementById('category')?.value || 'lost';
    const description = document.getElementById('description')?.value || '';
    const location = document.getElementById('location')?.value || '';
    const date = document.getElementById('date')?.value || '';
    const contact_info = document.getElementById('contact_info')?.value || '';

    console.log('Form data:', { title, category, description, location, date, contact_info });

    const formData = {
        title: title,
        category: category,
        description: description,
        location: location,
        date: date,
        contact_info: contact_info
    };

    // Validate form
    const errors = validateForm(formData);
    if (Object.keys(errors).length > 0) {
        displayErrors(errors);
        return;
    }

    try {
        console.log('Sending to API:', JSON.stringify(formData));
        
        const response = await fetch(`${API_BASE}/item`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();
        console.log('API response:', data);

        if (response.ok) {
            showToast('Item reported successfully!');
            // Reset form
            if (elements.itemForm) elements.itemForm.reset();
            // Reset to lost tab as default
            switchTab('lost');
            // Refresh data
            loadItems();
            loadStatistics();
            
            // Close mobile menu if open
            if (elements.navMenu) elements.navMenu.classList.remove('active');
        } else {
            showToast(data.error || 'Failed to submit report', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Network error. Please try again.', 'error');
    }
}

function validateForm(data) {
    const errors = {};

    if (!data.title || data.title.length < 3) {
        errors.title = 'Title must be at least 3 characters';
    }

    if (!data.description || data.description.length < 10) {
        errors.description = 'Description must be at least 10 characters';
    }

    if (!data.location || data.location.length < 3) {
        errors.location = 'Location must be at least 3 characters';
    }

    if (!data.date) {
        errors.date = 'Please select a date';
    } else if (new Date(data.date) > new Date()) {
        errors.date = 'Date cannot be in the future';
    }

    if (!data.contact_info || data.contact_info.length < 5) {
        errors.contact = 'Contact information must be at least 5 characters';
    }

    return errors;
}

function displayErrors(errors) {
    document.querySelectorAll('.error').forEach(function(el) {
        el.textContent = '';
    });
    
    Object.keys(errors).forEach(function(key) {
        const errorEl = document.getElementById(key + 'Error');
        if (errorEl) errorEl.textContent = errors[key];
    });
}

// ===== ITEM LOADING =====
async function loadItems() {
    try {
        const [lostRes, foundRes] = await Promise.all([
            fetch(`${API_BASE}/lost`),
            fetch(`${API_BASE}/found`)
        ]);

        const lostItems = await lostRes.json();
        const foundItems = await foundRes.json();

        displayItems('lost', lostItems);
        displayItems('found', foundItems);
    } catch (error) {
        console.error('Error loading items:', error);
        showToast('Failed to load items', 'error');
    }
}

function displayItems(category, items) {
    const grid = category === 'lost' ? elements.lostItemsGrid : elements.foundItemsGrid;
    
    if (!grid) return;

    if (!items || items.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box-open"></i>
                <p>No ${category} items reported</p>
                <button class="btn btn-outline btn-sm" onclick="window.location.href='#report'; setTimeout(function() { switchTab('${category}'); }, 100);">
                    <i class="fas fa-plus"></i> Report ${category === 'lost' ? 'Lost' : 'Found'} Item
                </button>
            </div>
        `;
        return;
    }

    grid.innerHTML = items.map(function(item) {
        return createItemCard(item);
    }).join('');
}

function createItemCard(item) {
    const statusClass = 'status-' + item.status;
    const statusIcon = {
        'active': 'fa-hourglass-half',
        'claimed': 'fa-hand-holding-heart',
        'resolved': 'fa-check-circle'
    }[item.status] || 'fa-question-circle';

    return `
        <div class="item-card" onclick="showItemDetails(${item.id})">
            <span class="item-badge ${item.category}">${item.category.toUpperCase()}</span>
            <h3 class="item-title">${escapeHtml(item.title)}</h3>
            <p class="item-description">${escapeHtml(item.description.substring(0, 100))}${item.description.length > 100 ? '...' : ''}</p>
            <div class="item-meta">
                <span><i class="fas fa-map-marker-alt"></i> ${escapeHtml(item.location)}</span>
                <span><i class="fas fa-calendar"></i> ${formatDate(item.date)}</span>
            </div>
            <div class="item-status ${statusClass}">
                <i class="fas ${statusIcon}"></i>
                Status: ${item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </div>
        </div>
    `;
}

// ===== ITEM DETAILS =====
window.showItemDetails = async function(id) {
    try {
        const response = await fetch(`${API_BASE}/item/${id}`);
        const item = await response.json();

        const statusOptions = ['active', 'claimed', 'resolved'].map(function(status) {
            return `<option value="${status}" ${item.status === status ? 'selected' : ''}>
                ${status.charAt(0).toUpperCase() + status.slice(1)}
            </option>`;
        }).join('');

        if (elements.modalContent) {
            elements.modalContent.innerHTML = `
                <div class="modal-item-detail">
                    <div class="detail-row">
                        <span class="detail-label">Title:</span>
                        <span class="detail-value">${escapeHtml(item.title)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Category:</span>
                        <span class="detail-value">
                            <span class="item-badge ${item.category}">${item.category.toUpperCase()}</span>
                        </span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Description:</span>
                        <span class="detail-value">${escapeHtml(item.description)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Location:</span>
                        <span class="detail-value"><i class="fas fa-map-marker-alt"></i> ${escapeHtml(item.location)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Date:</span>
                        <span class="detail-value"><i class="fas fa-calendar"></i> ${formatDate(item.date)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Contact:</span>
                        <span class="detail-value"><i class="fas fa-envelope"></i> ${escapeHtml(item.contact_info)}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Current Status:</span>
                        <span class="detail-value">
                            <span class="item-status status-${item.status}">
                                ${item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                            </span>
                        </span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Reported:</span>
                        <span class="detail-value"><i class="fas fa-clock"></i> ${formatDateTime(item.created_at)}</span>
                    </div>
                    ${item.updated_at !== item.created_at ? `
                    <div class="detail-row">
                        <span class="detail-label">Last Updated:</span>
                        <span class="detail-value"><i class="fas fa-sync-alt"></i> ${formatDateTime(item.updated_at)}</span>
                    </div>
                    ` : ''}
                </div>
                
                <div class="modal-actions">
                    <select id="statusSelect" class="status-select">
                        ${statusOptions}
                    </select>
                    <button onclick="updateItemStatus(${item.id})" class="btn btn-primary">
                        <i class="fas fa-sync-alt"></i> Update Status
                    </button>
                    <button onclick="deleteItem(${item.id})" class="btn btn-danger">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            `;
        }

        if (elements.modal) {
            elements.modal.style.display = 'block';
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Failed to load item details', 'error');
    }
};

// ===== STATUS UPDATE =====
window.updateItemStatus = async function(id) {
    const statusSelect = document.getElementById('statusSelect');
    if (!statusSelect) return;
    
    const status = statusSelect.value;
    
    try {
        console.log('Updating item ' + id + ' to status: ' + status);

        const response = await fetch(`${API_BASE}/item/${id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: status })
        });

        const data = await response.json();
        console.log('Update response:', data);

        if (response.ok) {
            showToast('Status updated to ' + status + ' successfully!');
            closeModal();
            loadItems();
            loadStatistics();
            updateCharts();
        } else {
            showToast(data.error || 'Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showToast('Network error. Please try again.', 'error');
    }
};

// ===== DELETE ITEM =====
window.deleteItem = async function(id) {
    if (!confirm('Are you sure you want to delete this item? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/item/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showToast('Item deleted successfully');
            closeModal();
            loadItems();
            loadStatistics();
            updateCharts();
        } else {
            const data = await response.json();
            showToast(data.error || 'Failed to delete item', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Network error. Please try again.', 'error');
    }
};

// ===== STATISTICS LOADING - SIMPLIFIED VERSION =====
async function loadStatistics() {
    try {
        console.log('Loading statistics...');
        const response = await fetch(`${API_BASE}/stats`);
        const stats = await response.json();
        console.log('Statistics loaded:', stats);

        // Update hero stats
        if (elements.statLost) elements.statLost.textContent = stats.lost?.total || 0;
        if (elements.statFound) elements.statFound.textContent = stats.found?.total || 0;
        if (elements.statResolved) elements.statResolved.textContent = stats.overall?.resolved || 0;

        // Update dashboard stats
        if (elements.totalItems) elements.totalItems.textContent = stats.overall?.total || 0;
        
        // New simplified dashboard elements
        const totalLostItems = document.getElementById('totalLostItems');
        if (totalLostItems) totalLostItems.textContent = stats.lost?.total || 0;
        
        const totalFoundItems = document.getElementById('totalFoundItems');
        if (totalFoundItems) totalFoundItems.textContent = stats.found?.total || 0;
        
        const totalResolvedItems = document.getElementById('totalResolvedItems');
        if (totalResolvedItems) totalResolvedItems.textContent = stats.overall?.resolved || 0;
        
        // Status summary counts
        const activeItemsCount = document.getElementById('activeItemsCount');
        if (activeItemsCount) activeItemsCount.textContent = stats.overall?.active || 0;
        
        const claimedItemsCount = document.getElementById('claimedItemsCount');
        if (claimedItemsCount) claimedItemsCount.textContent = stats.overall?.claimed || 0;
        
        const resolvedItemsCount = document.getElementById('resolvedItemsCount');
        if (resolvedItemsCount) resolvedItemsCount.textContent = stats.overall?.resolved || 0;

    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// ===== SEARCH FILTER =====
function filterItems(category) {
    const searchTerm = category === 'lost' 
        ? (elements.searchLost?.value.toLowerCase() || '') 
        : (elements.searchFound?.value.toLowerCase() || '');

    const cards = category === 'lost'
        ? document.querySelectorAll('#lostItemsGrid .item-card')
        : document.querySelectorAll('#foundItemsGrid .item-card');

    cards.forEach(function(card) {
        const title = card.querySelector('.item-title')?.textContent.toLowerCase() || '';
        const description = card.querySelector('.item-description')?.textContent.toLowerCase() || '';
        const location = card.querySelector('.item-meta span:first-child')?.textContent.toLowerCase() || '';
        
        const matches = title.includes(searchTerm) || 
                       description.includes(searchTerm) || 
                       location.includes(searchTerm);
        
        card.style.display = matches ? 'block' : 'none';
    });
}

// ===== MODAL CONTROLS =====
function closeModal() {
    if (elements.modal) {
        elements.modal.style.display = 'none';
    }
}

// ===== TOAST NOTIFICATION =====
function showToast(message, type = 'success') {
    if (!elements.toastMessage || !elements.toast) return;
    
    elements.toastMessage.textContent = message;
    elements.toast.classList.add('show');
    
    const icon = elements.toast.querySelector('i');
    if (icon) {
        icon.className = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
        icon.style.color = type === 'success' ? 'var(--success)' : 'var(--danger)';
    }

    setTimeout(function() {
        if (elements.toast) {
            elements.toast.classList.remove('show');
        }
    }, 3000);
}

// ===== MOBILE MENU =====
function toggleMobileMenu() {
    if (elements.navMenu) {
        elements.navMenu.classList.toggle('active');
    }
}

// ===== THEME TOGGLE =====
function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', newTheme);
    
    const icon = elements.themeToggle?.querySelector('i');
    if (icon) {
        if (newTheme === 'dark') {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
    }
}

// ===== SCROLL HANDLER =====
function handleScroll() {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }

    // Update active nav link
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-link');

    let current = '';
    sections.forEach(function(section) {
        if (section) {
            const sectionTop = section.offsetTop - 100;
            const sectionHeight = section.clientHeight;
            if (window.scrollY >= sectionTop) {
                current = section.getAttribute('id');
            }
        }
    });

    navLinks.forEach(function(link) {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + current) {
            link.classList.add('active');
        }
    });
}

// ===== UTILITY FUNCTIONS =====
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return String(unsafe)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return new Date(dateTimeString).toLocaleDateString(undefined, options);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = function() {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Make switchTab available globally for onclick handlers
window.switchTab = switchTab;

// ===== AUTO REFRESH =====
setInterval(function() {
    loadItems();
    loadStatistics();
}, 30000);