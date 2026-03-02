// test.js
console.log('Testing database connection...');

try {
    const { db, statements } = require('./config/db');
    console.log('✅ Database imported successfully');
    
    // Test a simple query
    const items = statements.getLostItems.all();
    console.log(`✅ Query working, found ${items.length} lost items`);
    
    console.log('\n✨ All systems go!');
} catch (error) {
    console.error('❌ Error:', error.message);
}