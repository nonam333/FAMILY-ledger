// Global variables
let expenses = [];
let ledgerEntries = [];
let pocketMoneyEntries = [];
let categoryChart = null;
let memberChart = null;

// API base URL for server endpoints
const API_BASE = window.location.origin;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    setDefaultDate();
});

// Initialize the application
async function initializeApp() {
    showLoading(true);
    try {
        await loadData();
        updateUI();
        initializeCharts();
    } catch (error) {
        console.error('Failed to initialize app:', error);
        showMessage('Failed to load application data', 'error');
    } finally {
        showLoading(false);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Form submissions
    document.getElementById('expenseForm').addEventListener('submit', handleExpenseSubmit);
    document.getElementById('ledgerForm').addEventListener('submit', handleLedgerSubmit);
    document.getElementById('pocketMoneyForm').addEventListener('submit', handlePocketMoneySubmit);

    // Category filter
    document.getElementById('categoryFilter').addEventListener('change', filterExpensesByCategory);
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Add auto-save functionality for forms
    setupAutoSave();
}

// Set default date to today
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('expenseDate').value = today;
    document.getElementById('ledgerDate').value = today;
    document.getElementById('pocketDate').value = today;
}

// Load data from server
async function loadData() {
    try {
        const [expensesResponse, ledgerResponse, pocketMoneyResponse] = await Promise.all([
            fetch(`${API_BASE}/api/expenses`),
            fetch(`${API_BASE}/api/ledger`),
            fetch(`${API_BASE}/api/pocket-money`)
        ]);

        if (expensesResponse.ok) {
            expenses = await expensesResponse.json();
        }
        
        if (ledgerResponse.ok) {
            ledgerEntries = await ledgerResponse.json();
        }
        
        if (pocketMoneyResponse.ok) {
            pocketMoneyEntries = await pocketMoneyResponse.json();
        }
    } catch (error) {
        console.error('Failed to load data:', error);
        // Initialize with empty arrays if server is not available
        expenses = [];
        ledgerEntries = [];
        pocketMoneyEntries = [];
    }
}

// Switch tabs
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    // Update charts if reports tab is selected
    if (tabName === 'reports') {
        setTimeout(updateCharts, 100);
    }
}

// Handle expense form submission
async function handleExpenseSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const expense = {
        id: Date.now().toString(),
        name: formData.get('name'),
        amount: parseFloat(formData.get('amount')),
        date: formData.get('date'),
        category: formData.get('category'),
        paidBy: formData.get('paidBy'),
        timestamp: new Date().toISOString()
    };

    // Validate expense data
    if (!validateExpense(expense)) {
        return;
    }

    showLoading(true);
    try {
        const response = await fetch(`${API_BASE}/api/expenses`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(expense)
        });

        if (response.ok) {
            expenses.push(expense);
            e.target.reset();
            setDefaultDate();
            clearFormData('expenseForm');
            updateUI();
            showMessage('Expense added successfully! 🎉', 'success');
        } else {
            throw new Error('Failed to save expense');
        }
    } catch (error) {
        console.error('Failed to add expense:', error);
        showMessage('Failed to add expense. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

// Handle ledger form submission
async function handleLedgerSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const ledgerEntry = {
        id: Date.now().toString(),
        fromPerson: formData.get('fromPerson'),
        toPerson: formData.get('toPerson'),
        amount: parseFloat(formData.get('amount')),
        date: formData.get('date'),
        description: formData.get('description') || '',
        timestamp: new Date().toISOString()
    };

    // Validate ledger entry
    if (!validateLedgerEntry(ledgerEntry)) {
        return;
    }

    showLoading(true);
    try {
        const response = await fetch(`${API_BASE}/api/ledger`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(ledgerEntry)
        });

        if (response.ok) {
            ledgerEntries.push(ledgerEntry);
            e.target.reset();
            setDefaultDate();
            clearFormData('ledgerForm');
            updateUI();
            showMessage('Ledger entry added successfully! 📝', 'success');
        } else {
            throw new Error('Failed to save ledger entry');
        }
    } catch (error) {
        console.error('Failed to add ledger entry:', error);
        showMessage('Failed to add ledger entry. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

// Handle pocket money form submission
async function handlePocketMoneySubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const pocketMoneyEntry = {
        id: Date.now().toString(),
        personName: formData.get('personName'),
        amount: parseFloat(formData.get('amount')),
        date: formData.get('date'),
        givenBy: formData.get('givenBy'),
        purpose: formData.get('purpose') || '',
        timestamp: new Date().toISOString()
    };

    // Validate pocket money entry
    if (!validatePocketMoney(pocketMoneyEntry)) {
        return;
    }

    showLoading(true);
    try {
        const response = await fetch(`${API_BASE}/api/pocket-money`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(pocketMoneyEntry)
        });

        if (response.ok) {
            pocketMoneyEntries.push(pocketMoneyEntry);
            e.target.reset();
            setDefaultDate();
            clearFormData('pocketMoneyForm');
            updateUI();
            showMessage('Pocket money entry added successfully! 💰', 'success');
        } else {
            throw new Error('Failed to save pocket money entry');
        }
    } catch (error) {
        console.error('Failed to add pocket money entry:', error);
        showMessage('Failed to add pocket money entry. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

// Validate expense data
function validateExpense(expense) {
    if (!expense.name.trim()) {
        showMessage('Please enter a description for the expense', 'error');
        document.getElementById('expenseName').focus();
        return false;
    }
    if (expense.amount <= 0 || isNaN(expense.amount)) {
        showMessage('Please enter a valid amount greater than 0', 'error');
        document.getElementById('expenseAmount').focus();
        return false;
    }
    if (!expense.category) {
        showMessage('Please select a category for this expense', 'error');
        document.getElementById('expenseCategory').focus();
        return false;
    }
    if (!expense.paidBy.trim()) {
        showMessage('Please enter who paid for this expense', 'error');
        document.getElementById('expensePaidBy').focus();
        return false;
    }
    if (!expense.date) {
        showMessage('Please select a date for this expense', 'error');
        document.getElementById('expenseDate').focus();
        return false;
    }
    return true;
}

// Validate ledger entry
function validateLedgerEntry(entry) {
    if (!entry.fromPerson.trim()) {
        showMessage('Please enter the person giving money', 'error');
        document.getElementById('ledgerFrom').focus();
        return false;
    }
    if (!entry.toPerson.trim()) {
        showMessage('Please enter the person receiving money', 'error');
        document.getElementById('ledgerTo').focus();
        return false;
    }
    if (entry.fromPerson.toLowerCase().trim() === entry.toPerson.toLowerCase().trim()) {
        showMessage('From person and to person cannot be the same', 'error');
        document.getElementById('ledgerTo').focus();
        return false;
    }
    if (entry.amount <= 0 || isNaN(entry.amount)) {
        showMessage('Please enter a valid amount greater than 0', 'error');
        document.getElementById('ledgerAmount').focus();
        return false;
    }
    if (!entry.date) {
        showMessage('Please select a date for this transaction', 'error');
        document.getElementById('ledgerDate').focus();
        return false;
    }
    return true;
}

// Validate pocket money entry
function validatePocketMoney(entry) {
    if (!entry.personName.trim()) {
        showMessage('Please enter the person name', 'error');
        document.getElementById('pocketPersonName').focus();
        return false;
    }
    if (!entry.givenBy.trim()) {
        showMessage('Please enter who gave the money', 'error');
        document.getElementById('pocketGivenBy').focus();
        return false;
    }
    if (entry.amount <= 0 || isNaN(entry.amount)) {
        showMessage('Please enter a valid amount greater than 0', 'error');
        document.getElementById('pocketAmount').focus();
        return false;
    }
    if (!entry.date) {
        showMessage('Please select a date for this entry', 'error');
        document.getElementById('pocketDate').focus();
        return false;
    }
    return true;
}

// Update all UI components
function updateUI() {
    updateExpensesTable();
    updateLedgerTable();
    updatePocketMoneyTable();
    updateBalanceSummary();
    updateBalanceCards();
    updateCharts();
}

// Update expenses table
function updateExpensesTable() {
    const tbody = document.getElementById('expensesTableBody');
    
    if (expenses.length === 0) {
        tbody.innerHTML = '<tr class="empty-state"><td colspan="6">No expenses added yet. Add your first expense above!</td></tr>';
        return;
    }

    // Sort expenses by date (newest first)
    const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    tbody.innerHTML = sortedExpenses.map(expense => `
        <tr class="slide-up">
            <td>${formatDate(expense.date)}</td>
            <td>${escapeHtml(expense.name)}</td>
            <td>
                <span class="category-badge category-${expense.category.toLowerCase()}">${expense.category}</span>
            </td>
            <td>₹${expense.amount.toFixed(2)}</td>
            <td>${escapeHtml(expense.paidBy)}</td>
            <td>
                <button class="btn btn-danger btn-sm" onclick="deleteExpense('${expense.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Update ledger table
function updateLedgerTable() {
    const tbody = document.getElementById('ledgerTableBody');
    
    if (ledgerEntries.length === 0) {
        tbody.innerHTML = '<tr class="empty-state"><td colspan="6">No ledger entries yet. Add your first entry above!</td></tr>';
        return;
    }

    // Sort ledger entries by date (newest first)
    const sortedEntries = [...ledgerEntries].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    tbody.innerHTML = sortedEntries.map(entry => `
        <tr class="slide-up">
            <td>${formatDate(entry.date)}</td>
            <td>${escapeHtml(entry.fromPerson)}</td>
            <td>${escapeHtml(entry.toPerson)}</td>
            <td>₹${entry.amount.toFixed(2)}</td>
            <td>${escapeHtml(entry.description) || '-'}</td>
            <td>
                <button class="btn btn-danger btn-sm" onclick="deleteLedgerEntry('${entry.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Update balance summary in header
function updateBalanceSummary() {
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    document.getElementById('totalExpenses').textContent = `₹${totalExpenses.toFixed(2)}`;
}

// Calculate and update member balances
function updateBalanceCards() {
    const balances = calculateMemberBalances();
    const container = document.getElementById('balanceCards');
    
    if (Object.keys(balances).length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No balance data available. Add some expenses or ledger entries to see balances.</p></div>';
        return;
    }

    container.innerHTML = Object.entries(balances)
        .sort(([, a], [, b]) => b - a) // Sort by balance (highest first)
        .map(([person, balance]) => {
            const isPositive = balance > 0;
            const isNegative = balance < 0;
            const isNeutral = balance === 0;
            
            let cardClass = 'balance-card ';
            let amountClass = 'amount ';
            let status = '';
            
            if (isPositive) {
                cardClass += 'positive';
                amountClass += 'positive';
                status = 'Should receive money';
            } else if (isNegative) {
                cardClass += 'negative';
                amountClass += 'negative';
                status = 'Should pay money';
            } else {
                cardClass += 'neutral';
                amountClass += 'neutral';
                status = 'All settled';
            }

            return `
                <div class="${cardClass}">
                    <h4>${escapeHtml(person)}</h4>
                    <div class="${amountClass}">₹${Math.abs(balance).toFixed(2)}</div>
                    <div class="status">${status}</div>
                </div>
            `;
        }).join('');
}

// Update pocket money table
function updatePocketMoneyTable() {
    const tbody = document.getElementById('pocketMoneyTableBody');
    
    if (pocketMoneyEntries.length === 0) {
        tbody.innerHTML = '<tr class="empty-state"><td colspan="6">No pocket money records yet. Add your first entry above!</td></tr>';
        return;
    }

    // Sort pocket money entries by date (newest first)
    const sortedEntries = [...pocketMoneyEntries].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    tbody.innerHTML = sortedEntries.map(entry => `
        <tr class="slide-up">
            <td>${formatDate(entry.date)}</td>
            <td>${escapeHtml(entry.personName)}</td>
            <td>₹${entry.amount.toFixed(2)}</td>
            <td>${escapeHtml(entry.givenBy)}</td>
            <td>${escapeHtml(entry.purpose) || '-'}</td>
            <td>
                <button class="btn btn-danger btn-sm" onclick="deletePocketMoney('${entry.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Calculate member balances
function calculateMemberBalances() {
    const balances = {};

    // Add expenses (positive for payer, negative for others)
    expenses.forEach(expense => {
        const payer = expense.paidBy;
        if (!balances[payer]) balances[payer] = 0;
        balances[payer] += expense.amount;
    });

    // Add ledger entries (money transfers)
    ledgerEntries.forEach(entry => {
        const from = entry.fromPerson;
        const to = entry.toPerson;
        
        if (!balances[from]) balances[from] = 0;
        if (!balances[to]) balances[to] = 0;
        
        balances[from] -= entry.amount; // Person giving money
        balances[to] += entry.amount;   // Person receiving money
    });

    return balances;
}

// Filter expenses by category
function filterExpensesByCategory() {
    const selectedCategory = document.getElementById('categoryFilter').value;
    const tbody = document.getElementById('expensesTableBody');
    const rows = tbody.querySelectorAll('tr:not(.empty-state)');

    rows.forEach(row => {
        const categoryCell = row.querySelector('td:nth-child(3)');
        if (!categoryCell) return;

        const category = categoryCell.textContent.trim();
        if (!selectedCategory || category === selectedCategory) {
            row.style.display = '';
            row.classList.add('fade-in');
        } else {
            row.style.display = 'none';
        }
    });
}

// Initialize charts
function initializeCharts() {
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    const memberCtx = document.getElementById('memberChart').getContext('2d');

    // Category Chart
    categoryChart = new Chart(categoryCtx, {
        type: 'pie',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    '#4caf50', '#2196f3', '#ff9800', '#e91e63',
                    '#9c27b0', '#00bcd4', '#8bc34a', '#ffeb3b'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                }
            },
            animation: {
                animateRotate: true,
                duration: 1000
            }
        }
    });

    // Member Chart
    memberChart = new Chart(memberCtx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Total Expenses',
                data: [],
                backgroundColor: 'rgba(76, 175, 80, 0.8)',
                borderColor: 'rgba(76, 175, 80, 1)',
                borderWidth: 2,
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + value;
                        }
                    }
                }
            },
            animation: {
                duration: 1000,
                easing: 'easeOutQuart'
            }
        }
    });
}

// Update charts with current data
function updateCharts() {
    if (!categoryChart || !memberChart) return;

    // Update category chart
    const categoryData = {};
    expenses.forEach(expense => {
        categoryData[expense.category] = (categoryData[expense.category] || 0) + expense.amount;
    });

    categoryChart.data.labels = Object.keys(categoryData);
    categoryChart.data.datasets[0].data = Object.values(categoryData);
    categoryChart.update('active');

    // Update member chart
    const memberData = {};
    expenses.forEach(expense => {
        memberData[expense.paidBy] = (memberData[expense.paidBy] || 0) + expense.amount;
    });

    memberChart.data.labels = Object.keys(memberData);
    memberChart.data.datasets[0].data = Object.values(memberData);
    memberChart.update('active');
}

// Delete expense
async function deleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense?')) {
        return;
    }

    showLoading(true);
    try {
        const response = await fetch(`${API_BASE}/api/expenses/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            expenses = expenses.filter(expense => expense.id !== id);
            updateUI();
            showMessage('Expense deleted successfully!', 'success');
        } else {
            throw new Error('Failed to delete expense');
        }
    } catch (error) {
        console.error('Failed to delete expense:', error);
        showMessage('Failed to delete expense. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

// Delete ledger entry
async function deleteLedgerEntry(id) {
    if (!confirm('Are you sure you want to delete this ledger entry?')) {
        return;
    }

    showLoading(true);
    try {
        const response = await fetch(`${API_BASE}/api/ledger/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            ledgerEntries = ledgerEntries.filter(entry => entry.id !== id);
            updateUI();
            showMessage('Ledger entry deleted successfully!', 'success');
        } else {
            throw new Error('Failed to delete ledger entry');
        }
    } catch (error) {
        console.error('Failed to delete ledger entry:', error);
        showMessage('Failed to delete ledger entry. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

// Delete pocket money entry
async function deletePocketMoney(id) {
    if (!confirm('Are you sure you want to delete this pocket money entry?')) {
        return;
    }

    showLoading(true);
    try {
        const response = await fetch(`${API_BASE}/api/pocket-money/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            pocketMoneyEntries = pocketMoneyEntries.filter(entry => entry.id !== id);
            updateUI();
            showMessage('Pocket money entry deleted successfully!', 'success');
        } else {
            throw new Error('Failed to delete pocket money entry');
        }
    } catch (error) {
        console.error('Failed to delete pocket money entry:', error);
        showMessage('Failed to delete pocket money entry. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showLoading(show) {
    const loading = document.getElementById('loading');
    const loadingToast = document.getElementById('loadingToast');
    
    if (show) {
        loading.classList.add('show');
        loadingToast.classList.add('show');
        // Disable form submissions during loading
        document.querySelectorAll('form button[type="submit"]').forEach(btn => {
            btn.disabled = true;
        });
    } else {
        loading.classList.remove('show');
        loadingToast.classList.remove('show');
        // Re-enable form submissions
        document.querySelectorAll('form button[type="submit"]').forEach(btn => {
            btn.disabled = false;
        });
    }
}

function showMessage(text, type) {
    const message = document.getElementById('message');
    message.textContent = text;
    message.className = `message ${type}`;
    message.classList.add('show');

    // Auto-hide success messages after 3 seconds, error messages after 5 seconds
    const timeout = type === 'error' ? 5000 : 3000;
    setTimeout(() => {
        message.classList.remove('show');
    }, timeout);
    
    // Allow manual dismissal by clicking
    message.onclick = () => {
        message.classList.remove('show');
    };
}

// Add CSS for category badges
const style = document.createElement('style');
style.textContent = `
    .category-badge {
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 0.8rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    .category-food { background: #e8f5e8; color: #2e7d32; }
    .category-transportation { background: #e3f2fd; color: #1565c0; }
    .category-entertainment { background: #fff3e0; color: #ef6c00; }
    .category-shopping { background: #fce4ec; color: #c2185b; }
    .category-utilities { background: #f3e5f5; color: #7b1fa2; }
    .category-healthcare { background: #e0f2f1; color: #00695c; }
    .category-education { background: #fff8e1; color: #f57f17; }
    .category-other { background: #f5f5f5; color: #616161; }
    
    .btn-sm {
        padding: 8px 12px;
        font-size: 0.8rem;
    }
`;
document.head.appendChild(style);

// Keyboard shortcuts
function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + Enter to submit active form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const activeForm = document.querySelector('form:has(input:focus), form:has(select:focus)');
        if (activeForm) {
            e.preventDefault();
            activeForm.querySelector('button[type="submit"]').click();
        }
    }
    
    // Tab navigation shortcuts
    if (e.altKey) {
        switch(e.key) {
            case '1':
                e.preventDefault();
                switchTab('expenses');
                break;
            case '2':
                e.preventDefault();
                switchTab('ledger');
                break;
            case '3':
                e.preventDefault();
                switchTab('pocket-money');
                break;
            case '4':
                e.preventDefault();
                switchTab('reports');
                break;
            case '5':
                e.preventDefault();
                switchTab('balances');
                break;
        }
    }
}

// Auto-save form data to localStorage
function setupAutoSave() {
    const forms = ['expenseForm', 'ledgerForm', 'pocketMoneyForm'];
    
    forms.forEach(formId => {
        const form = document.getElementById(formId);
        if (form) {
            // Load saved data on page load
            loadFormData(formId);
            
            // Save data on input change
            form.addEventListener('input', () => saveFormData(formId));
            form.addEventListener('change', () => saveFormData(formId));
            
            // Clear saved data on successful submission
            form.addEventListener('submit', () => {
                setTimeout(() => clearFormData(formId), 1000);
            });
        }
    });
}

function saveFormData(formId) {
    const form = document.getElementById(formId);
    const formData = new FormData(form);
    const data = {};
    
    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }
    
    localStorage.setItem(`${formId}_autosave`, JSON.stringify(data));
}

function loadFormData(formId) {
    const saved = localStorage.getItem(`${formId}_autosave`);
    if (saved) {
        try {
            const data = JSON.parse(saved);
            const form = document.getElementById(formId);
            
            Object.entries(data).forEach(([key, value]) => {
                const input = form.querySelector(`[name="${key}"]`);
                if (input && value) {
                    input.value = value;
                }
            });
        } catch (e) {
            console.warn('Failed to load auto-saved form data:', e);
        }
    }
}

function clearFormData(formId) {
    localStorage.removeItem(`${formId}_autosave`);
}

// Enhanced table animations
function animateTableUpdate(tableId, newRowsHtml) {
    const tbody = document.querySelector(`#${tableId} tbody`);
    
    // Fade out existing rows
    const existingRows = tbody.querySelectorAll('tr:not(.empty-state)');
    existingRows.forEach(row => {
        row.style.opacity = '0.5';
        row.style.transform = 'translateX(-10px)';
    });
    
    // Update content after short delay
    setTimeout(() => {
        tbody.innerHTML = newRowsHtml;
        
        // Animate in new rows
        const newRows = tbody.querySelectorAll('tr:not(.empty-state)');
        newRows.forEach((row, index) => {
            row.style.opacity = '0';
            row.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                row.style.transition = 'all 0.3s ease';
                row.style.opacity = '1';
                row.style.transform = 'translateY(0)';
            }, index * 50);
        });
    }, 200);
}

// Performance optimization: debounce expensive operations
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Debounced chart updates
const debouncedChartUpdate = debounce(updateCharts, 300);

// Replace direct updateCharts calls with debounced version in updateUI
const originalUpdateUI = updateUI;
updateUI = function() {
    updateExpensesTable();
    updateLedgerTable();
    updatePocketMoneyTable();
    updateBalanceSummary();
    updateBalanceCards();
    debouncedChartUpdate();
};
