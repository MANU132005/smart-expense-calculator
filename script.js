let expenses = JSON.parse(localStorage.getItem('expenses')) || [];
let budget = parseFloat(localStorage.getItem('budget')) || 2000.00;
let expenseChartInstance = null;

const budgetInput = document.getElementById('budgetInput');
const saveBudgetBtn = document.getElementById('saveBudgetBtn');
const budgetPercentText = document.getElementById('budgetPercentText');
const budgetProgressBar = document.getElementById('budgetProgressBar');
const expenseForm = document.getElementById('expenseForm');
const expenseName = document.getElementById('expenseName');
const expenseAmount = document.getElementById('expenseAmount');
const expenseCategory = document.getElementById('expenseCategory');
const expenseList = document.getElementById('expenseList');
const statBudget = document.getElementById('statBudget');
const statSpent = document.getElementById('statSpent');
const statRemaining = document.getElementById('statRemaining');
const exportCsvBtn = document.getElementById('exportCsvBtn');

document.addEventListener('DOMContentLoaded', () => {
    budgetInput.value = budget;
    updateDashboard();
    expenseForm.addEventListener('submit', addExpense);
    saveBudgetBtn.addEventListener('click', updateBudget);
    exportCsvBtn.addEventListener('click', exportToCSV);
});

function updateBudget() {
    const newBudget = parseFloat(budgetInput.value);
    if (!isNaN(newBudget) && newBudget > 0) {
        budget = newBudget;
        localStorage.setItem('budget', budget);
        updateDashboard();
    }
}

function addExpense(e) {
    e.preventDefault();
    const name = expenseName.value.trim();
    const amount = parseFloat(expenseAmount.value);
    const category = expenseCategory.value;
    if (name && !isNaN(amount) && amount > 0) {
        expenses.push({ id: Date.now(), name, amount, category });
        localStorage.setItem('expenses', JSON.stringify(expenses));
        expenseForm.reset();
        updateDashboard();
    }
}

function deleteExpense(id) {
    expenses = expenses.filter(e => e.id !== id);
    localStorage.setItem('expenses', JSON.stringify(expenses));
    updateDashboard();
}

function updateDashboard() {
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const remaining = budget - totalSpent;
    const spentPercent = Math.min((totalSpent / budget) * 100, 100);

    statBudget.innerText = `$${budget.toFixed(2)}`;
    statSpent.innerText = `$${totalSpent.toFixed(2)}`;
    statRemaining.innerText = `$${remaining.toFixed(2)}`;

    if (remaining < 0) {
        statRemaining.className = 'fs-3 fw-bold text-danger';
    } else {
        statRemaining.className = 'fs-3 fw-bold text-white';
    }

    budgetPercentText.innerText = `${Math.round(spentPercent)}%`;
    budgetProgressBar.style.width = `${spentPercent}%`;
    budgetProgressBar.className = spentPercent > 90 ? 'progress-bar bg-danger' : (spentPercent > 70 ? 'progress-bar bg-warning' : 'progress-bar bg-emerald');

    expenseList.innerHTML = '';
    expenses.slice().reverse().forEach(e => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="fw-semibold text-white">${escapeHTML(e.name)}</td>
            <td><span class="badge bg-secondary">${e.category}</span></td>
            <td class="text-danger fw-medium">-$${e.amount.toFixed(2)}</td>
            <td class="text-end">
                <button class="btn-delete" onclick="deleteExpense(${e.id})"><i class="fa-solid fa-trash-can"></i></button>
            </td>
        `;
        expenseList.appendChild(tr);
    });
    updateChart();
}

function updateChart() {
    const categoryTotals = { Housing: 0, Food: 0, Transportation: 0, Entertainment: 0, Utilities: 0, Others: 0 };
    expenses.forEach(e => { if (categoryTotals[e.category] !== undefined) categoryTotals[e.category] += e.amount; });
    const data = Object.values(categoryTotals);
    const hasExpenses = data.some(val => val > 0);

    if (expenseChartInstance) expenseChartInstance.destroy();
    const ctx = document.getElementById('expenseChart').getContext('2d');
    expenseChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: hasExpenses ? Object.keys(categoryTotals) : ['No Data'],
            datasets: [{
                data: hasExpenses ? data : [1],
                backgroundColor: hasExpenses ? ['#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#64748b'] : ['#334155'],
                borderWidth: 0
            }]
        },
        options: { plugins: { legend: { display: false } }, cutout: '75%', responsive: true, maintainAspectRatio: false }
    });
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

function exportToCSV() {
    if (expenses.length === 0) return alert("No expenses to export!");
    let csv = "ID,Name,Category,Amount\n" + expenses.map(e => `${e.id},"${e.name.replace(/"/g, '""')}","${e.category}",${e.amount}`).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `expenses_report.csv`;
    link.click();
}