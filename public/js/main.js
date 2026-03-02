// API Base URL
const API_BASE = '/api';

// DOM Elements
const itemForm = document.getElementById('itemForm');
const lostItemsGrid = document.getElementById('lostItemsGrid');
const foundItemsGrid = document.getElementById('foundItemsGrid');
const modal = document.getElementById('itemModal');
const modalContent = document.getElementById('modalContent');
const closeBtn = document.querySelector('.close');
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
const navMenu = document.querySelector('.nav-menu');

// Set max date for date input
document.getElementById('date').max = new Date().toISOString().split('T')[0];

// Mobile menu toggle
mobileMenuBtn.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Close mobile menu when clicking a link
document.querySelectorAll('.nav-menu a').forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// Form validation
const validateForm = (formData) => {
    const errors = {};
    
    if (!formData.title || formData.title.length < 3) {
        errors.title = 'Title must be at least 3 characters';
    }
    
    if (!formData.description || formData.description.length < 10) {
        errors.description = 'Description must be at least 10 characters';
    }
    
    if (!formData.category) {
        errors.category = 'Please select a category';
    }
    
    if (!formData.location || formData.location.length < 3) {
        errors.location = 'Location must be at least 3 characters';
    }
    
    if (!formData.date) {
        errors.date = 'Please select a date';
    } else if (new Date(formData.date) > new Date()) {
        errors.date = 'Date cannot be in the future';
    }
    
    if (!formData.contact_info || formData.contact_info.length < 5) {
        errors.contact = 'Contact information must be at least 5 characters';
    }
    
    return errors;
};

// Display form errors
const displayErrors = (errors) => {
    // Clear all errors
    document.querySelectorAll('.error').forEach(el => el.textContent = '');
    
    // Display new errors
    Object.keys(errors).forEach(key => {
        const errorEl = document.getElementById(`${key}Error`);
        if (errorEl) {
            errorEl.textContent = errors[key];
        }
    });
};

// Item form submission
itemForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = {
        title: document.getElementById('title').value,
        category: document.getElementById('category').value,
        description: document.getElementById('description').value,
        location: document.getElementById('location').value,
        date: document.getElementById('date').value,
        contact_info: document.getElementById('contact_info').value
    };
    
    // Client-side validation
    const errors = validateForm(formData);
    if (Object.keys(errors).length > 0) {
        displayErrors(errors);
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/item`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (response.ok) {
            alert('Item reported successfully!');
            itemForm.reset();
            loadItems(); // Refresh items
        } else {
            const data = await response.json();
            alert('Error: ' + (data.error || 'Failed to submit report'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Network error. Please try again.');
    }
});

// Load items from API
const loadItems = async () => {
    // Show loading spinners
    lostItemsGrid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    foundItemsGrid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    
    try {
        // Fetch lost items
        const lostResponse = await fetch(`${API_BASE}/lost`);
        const lostItems = await lostResponse.json();
        
        // Fetch found items
        const foundResponse = await fetch(`${API_BASE}/found`);
        const foundItems = await foundResponse.json();
        
        // Display items
        displayItems('lost', lostItems);
        displayItems('found', foundItems);
    } catch (error) {
        console.error('Error loading items:', error);
        lostItemsGrid.innerHTML = '<p class="error">Failed to load items</p>';
        foundItemsGrid.innerHTML = '<p class="error">Failed to load items</p>';
    }
};

// Display items in grid
const displayItems = (category, items) => {
    const grid = category === 'lost' ? lostItemsGrid : foundItemsGrid;
    
    if (items.length === 0) {
        grid.innerHTML = '<p class="no-items">No items reported</p>';
        return;
    }
    
    grid.innerHTML = items.map(item => `
        <div class="item-card" onclick="showItemDetails(${item.id})">
            <span class="item-category ${item.category}">${item.category.toUpperCase()}</span>
            <h3 class="item-title">${escapeHtml(item.title)}</h3>
            <p class="item-location">📍 ${escapeHtml(item.location)}</p>
            <p class="item-date">📅 ${new Date(item.date).toLocaleDateString()}</p>
            <p class="item-status status-${item.status}">Status: ${item.status}</p>
        </div>
    `).join('');
};

// Escape HTML to prevent XSS
const escapeHtml = (unsafe) => {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

// Show item details in modal
window.showItemDetails = async (id) => {
    try {
        const response = await fetch(`${API_BASE}/item/${id}`);
        const item = await response.json();
        
        modalContent.innerHTML = `
            <h2>${escapeHtml(item.title)}</h2>
            <p><strong>Category:</strong> ${item.category}</p>
            <p><strong>Description:</strong> ${escapeHtml(item.description)}</p>
            <p><strong>Location:</strong> ${escapeHtml(item.location)}</p>
            <p><strong>Date:</strong> ${new Date(item.date).toLocaleDateString()}</p>
            <p><strong>Contact:</strong> ${escapeHtml(item.contact_info)}</p>
            <p><strong>Status:</strong> ${item.status}</p>
            <p><strong>Reported:</strong> ${new Date(item.created_at).toLocaleString()}</p>
            
            <div style="margin-top: 2rem; display: flex; gap: 1rem;">
                <select id="statusSelect" class="form-group" style="padding: 0.5rem;">
                    <option value="active" ${item.status === 'active' ? 'selected' : ''}>Active</option>
                    <option value="claimed" ${item.status === 'claimed' ? 'selected' : ''}>Claimed</option>
                    <option value="resolved" ${item.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                </select>
                <button onclick="updateStatus(${item.id})" class="btn btn-primary">Update Status</button>
                <button onclick="deleteItem(${item.id})" class="btn btn-danger">Delete</button>
            </div>
        `;
        
        modal.style.display = 'block';
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to load item details');
    }
};

// Update item status
window.updateStatus = async (id) => {
    const status = document.getElementById('statusSelect').value;
    
    try {
        const response = await fetch(`${API_BASE}/item/${id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            alert('Status updated successfully!');
            modal.style.display = 'none';
            loadItems(); // Refresh items
        } else {
            alert('Failed to update status');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Network error');
    }
};

// Delete item
window.deleteItem = async (id) => {
    if (!confirm('Are you sure you want to delete this item?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/item/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Item deleted successfully!');
            modal.style.display = 'none';
            loadItems(); // Refresh items
        } else {
            alert('Failed to delete item');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Network error');
    }
};

// Close modal
closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
    }
});

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

// Highlight active navigation link
window.addEventListener('scroll', () => {
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-menu a');
    
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (pageYOffset >= sectionTop - 60) {
            current = section.getAttribute('id');
        }
    });
    
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('active');
        }
    });
});

// Initial load
loadItems();

// Auto-refresh items every 30 seconds (for real-time updates)
setInterval(loadItems, 30000);