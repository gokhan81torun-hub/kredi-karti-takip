// State
let myCards = JSON.parse(localStorage.getItem('myCards')) || [];
let debts = JSON.parse(localStorage.getItem('debts')) || [];

// DOM Elements
const cardDefForm = document.getElementById('card-form');
const bankSelect = document.getElementById('bank-select');
const cutoffDayInput = document.getElementById('cutoff-day');
const cardLimitInput = document.getElementById('card-limit');
const currentDebtInput = document.getElementById('current-debt');
const definedCardsContainer = document.getElementById('cards-container');
const cardList = document.getElementById('card-list');
const historyList = document.getElementById('history-list');
const clearAllBtn = document.getElementById('clear-all-btn');

// Sidebar Elements (Moved to top to prevent ReferenceError)
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const sidebarHistoryList = document.getElementById('sidebar-history-list');
const historyMonthFilter = document.getElementById('history-month-filter');

// Confirm Modal Elements (Moved to top)
const confirmModal = document.getElementById('confirm-modal');
const confirmMessage = document.getElementById('confirm-message');
const confirmYesBtn = document.getElementById('confirm-yes-btn');
// Removed duplicate declaration
// Removed global callback variable to prevent stale state

// Modal Elements
const debtModal = document.getElementById('debt-modal');
const modalDebtForm = document.getElementById('modal-debt-form');
const modalAmountInput = document.getElementById('modal-amount');
const modalIsInstallmentCheckbox = document.getElementById('modal-is-installment');
const modalInstallmentCountGroup = document.getElementById('modal-installment-count-group');
const modalInstallmentCountInput = document.getElementById('modal-installment-count');
const modalCardName = document.getElementById('modal-card-name');
const modalCardIdInput = document.getElementById('modal-card-id');
const modalEditingDebtIdInput = document.getElementById('modal-editing-debt-id');
const modalAdviceBox = document.getElementById('modal-advice');

// Event Listeners
cardDefForm.addEventListener('submit', handleCardDefSubmit);
if (clearAllBtn) {
    clearAllBtn.addEventListener('click', clearAllData);
}

// Modal Event Listeners
modalDebtForm.addEventListener('submit', handleModalDebtSubmit);
modalIsInstallmentCheckbox.addEventListener('change', toggleModalInstallmentInput);

// Input Formatting Listeners
[cardLimitInput, currentDebtInput, modalAmountInput].forEach(input => {
    input.addEventListener('input', function (e) {
        formatCurrencyInput(e.target);
    });
});

function formatCurrencyInput(input) {
    let value = input.value.replace(/[^0-9,]/g, ''); // Sadece rakam ve virgül
    if (value.indexOf(',') !== -1) {
        const parts = value.split(',');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, "."); // Binlik ayracı
        input.value = parts[0] + ',' + parts[1].substring(0, 2); // Virgülden sonra max 2 hane
    } else {
        input.value = value.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
}

function parseCurrencyInput(value) {
    if (!value) return 0;
    // Noktaları kaldır, virgülü noktaya çevir
    return parseFloat(value.replace(/\./g, '').replace(',', '.')) || 0;
}


// Initial Render
renderDefinedCards();
renderDebts();
renderHistory();

// Tab Event Listeners
document.getElementById('tab-btn-cards').addEventListener('click', () => switchTab('cards'));
document.getElementById('tab-btn-list').addEventListener('click', () => switchTab('list'));
document.getElementById('tab-btn-history').addEventListener('click', () => switchTab('history'));

// Global Functions for HTML access
window.switchTab = switchTab;
window.deleteDebt = deleteDebt;
window.togglePaid = togglePaid;
window.deleteDefinedCard = deleteDefinedCard;
window.openDebtModal = openDebtModal;
window.closeModal = closeModal;
window.payMinimum = payMinimum;
window.payMinimum = payMinimum;
window.closeConfirmModal = closeConfirmModal;

// Confirm Modal Elements - Moved to top
// const confirmModal = document.getElementById('confirm-modal');
// const confirmMessage = document.getElementById('confirm-message');
// const confirmYesBtn = document.getElementById('confirm-yes-btn');
// let currentConfirmCallback = null;

function showConfirmModal(message, callback) {
    confirmMessage.textContent = message;
    confirmModal.style.display = 'block';

    // Direct assignment to onclick to ensure the correct callback is used for THIS instance
    confirmYesBtn.onclick = async function () {
        try {
            if (callback) await callback();
        } catch (error) {
            console.error('Confirm Action Failed:', error);
            alert('İşlem sırasında bir hata oluştu: ' + error.message);
        } finally {
            closeConfirmModal();
        }
    };
}

function closeConfirmModal() {
    confirmModal.style.display = 'none';
    confirmYesBtn.onclick = null; // Cleanup
}

// Global onclick removed - handled inside showConfirmModal

// Close modal when clicking outside
window.onclick = function (event) {
    if (event.target == debtModal) {
        closeModal();
    }
    if (event.target == confirmModal) {
        closeConfirmModal();
    }
}
// --- Tab Logic ---
function switchTab(tabName) {
    const sections = document.querySelectorAll('.tab-content');
    sections.forEach(el => el.style.display = 'none');

    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));

    if (tabName === 'cards') {
        const el = document.getElementById('card-form-section');
        if (el) el.style.display = 'block';
        document.querySelectorAll('.tab-btn')[0].classList.add('active');
    } else if (tabName === 'list') {
        const el = document.getElementById('cards-list-section');
        if (el) el.style.display = 'block';
        document.querySelectorAll('.tab-btn')[1].classList.add('active');
    } else if (tabName === 'history') {
        const el = document.getElementById('history-section');
        if (el) el.style.display = 'block';
        document.querySelectorAll('.tab-btn')[2].classList.add('active');
    }
}

// --- Card Definition Logic ---
function handleCardDefSubmit(e) {
    e.preventDefault();
    const newCard = {
        id: Date.now().toString(),
        bankName: bankSelect.value,
        cutoffDay: parseInt(cutoffDayInput.value),
        limit: parseCurrencyInput(cardLimitInput.value),
        currency: document.querySelector('input[name="currency"]:checked').value
    };
    myCards.push(newCard);
    saveCards();

    // Mevcut borç varsa ekle
    const currentDebt = parseCurrencyInput(currentDebtInput.value);
    if (currentDebt > 0) {
        addDebt(newCard.id, currentDebt, false, 1, 'Devreden Borç', newCard.currency);
    }

    renderDefinedCards();
    cardDefForm.reset();
    alert('Kart başarıyla eklendi!');
    switchTab('list'); // Kart eklenince listeye yönlendir
}

function deleteDefinedCard(id) {
    showConfirmModal('Bu kartı ve karta ait tüm borçları silmek istediğinize emin misiniz?', () => {
        myCards = myCards.filter(c => c.id !== id);
        debts = debts.filter(d => d.cardId !== id); // İlişkili borçları da sil
        saveCards();
        saveDebts();
        renderDefinedCards();
        renderDebts();
        renderHistory();
    });
}

function renderDefinedCards() {
    definedCardsContainer.innerHTML = '';

    if (myCards.length === 0) {
        definedCardsContainer.innerHTML = '<p style="text-align:center; color:#6B7280;">Henüz tanımlı kartınız yok.</p>';
        return;
    }

    myCards.forEach(card => {
        // Limit doluluk oranı hesapla (Sadece aynı para birimindeki borçlar)
        const cardDebts = debts.filter(d => d.cardId === card.id && !d.isPaid && (d.currency || 'TRY') === (card.currency || 'TRY'));
        const totalCardDebt = cardDebts.reduce((sum, d) => sum + d.amount, 0);
        const usageRatio = (totalCardDebt / card.limit) * 100;
        const currencySymbol = getCurrencySymbol(card.currency || 'TRY');

        let limitWarning = '';
        if (usageRatio >= 80) {
            limitWarning = `<span class="limit-warning">⚠️ Limit Doluluğu: %${usageRatio.toFixed(1)} (Kredi Puanı Riski!)</span>`;
        }

        // Calculate Next Cutoff Date
        const today = new Date();
        let nextCutoffYear = today.getFullYear();
        let nextCutoffMonth = today.getMonth();

        if (today.getDate() > card.cutoffDay) {
            nextCutoffMonth++;
            if (nextCutoffMonth > 11) {
                nextCutoffMonth = 0;
                nextCutoffYear++;
            }
        }

        let nextCutoffDate = new Date(nextCutoffYear, nextCutoffMonth, card.cutoffDay);

        // Weekend Check for Cutoff (Shift to Monday)
        if (nextCutoffDate.getDay() === 6) { // Saturday
            nextCutoffDate.setDate(nextCutoffDate.getDate() + 2);
        } else if (nextCutoffDate.getDay() === 0) { // Sunday
            nextCutoffDate.setDate(nextCutoffDate.getDate() + 1);
        }

        const nextCutoffStr = nextCutoffDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });

        // Calculate Final Payment Date (Cutoff + 10 Days)
        let paymentDate = new Date(nextCutoffDate);
        paymentDate.setDate(paymentDate.getDate() + 10);

        // Weekend Check for Payment (Shift to Monday)
        if (paymentDate.getDay() === 6) { // Saturday
            paymentDate.setDate(paymentDate.getDate() + 2);
        } else if (paymentDate.getDay() === 0) { // Sunday
            paymentDate.setDate(paymentDate.getDate() + 1);
        }

        const paymentDateStr = paymentDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });

        const div = document.createElement('div');
        div.className = 'defined-card-item';
        div.innerHTML = `
            <div class="defined-card-info">
                <span class="defined-card-name">${card.bankName}</span>
                <span class="defined-card-meta">
                    Kesim: ${nextCutoffStr}<br>
                    Son Ödeme: <strong>${paymentDateStr}</strong><br>
                    Limit: ${card.limit.toLocaleString('tr-TR')} ${currencySymbol}
                </span>
                ${limitWarning}
            </div>
            <div style="display:flex; gap:10px; align-items:center;">
                <button class="btn-add-debt" onclick="openDebtModal('${card.id}')">+ Borç Ekle</button>
                <button class="btn-delete" onclick="deleteDefinedCard('${card.id}')">🗑️</button>
            </div>
        `;
        definedCardsContainer.appendChild(div);
    });
}

// --- Modal & Debt Logic ---
// --- Modal & Debt Logic ---
function openDebtModal(cardId, debtId = null) {
    const card = myCards.find(c => c.id === cardId);
    if (!card) return;

    modalCardIdInput.value = cardId;
    modalAdviceBox.style.display = 'none';

    if (debtId) {
        // Edit Mode
        const debt = debts.find(d => d.id === debtId);
        if (!debt) return;

        modalEditingDebtIdInput.value = debtId;
        modalCardName.textContent = `${card.bankName} - Borç Düzenle`;
        modalAmountInput.value = debt.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 });
        modalIsInstallmentCheckbox.checked = debt.isInstallment;

        if (debt.isInstallment) {
            modalInstallmentCountGroup.style.display = 'block';
            modalInstallmentCountInput.value = debt.totalInstallments;
        } else {
            modalInstallmentCountGroup.style.display = 'none';
            modalInstallmentCountInput.value = '';
        }

        // Set Currency
        const currency = debt.currency || 'TRY';
        const radio = document.querySelector(`input[name="currency"][value="${currency}"]`);
        if (radio) radio.checked = true;

    } else {
        // Add Mode
        modalEditingDebtIdInput.value = '';
        modalCardName.textContent = `${card.bankName} - Borç Ekle`;
        modalAmountInput.value = '';
        modalIsInstallmentCheckbox.checked = false;
        modalInstallmentCountGroup.style.display = 'none';
        modalInstallmentCountInput.value = '';

        // Reset Currency to TRY
        const tryRadio = document.querySelector('input[name="currency"][value="TRY"]');
        if (tryRadio) tryRadio.checked = true;

        // Smart Advice Check (Only for new debts)
        const today = new Date();
        const currentDay = today.getDate();
        const cutoffDay = card.cutoffDay;
        let daysToCutoff = cutoffDay - currentDay;

        if (daysToCutoff >= 0 && daysToCutoff <= 2) {
            modalAdviceBox.style.display = 'flex';
            modalAdviceBox.innerHTML = `⚠️ Hesap kesimine sadece ${daysToCutoff === 0 ? 'bugün' : daysToCutoff + ' gün'} kaldı! Bu harcamayı ${daysToCutoff + 1} gün ertelersen ödemesi 1 ay sonraya sarkar!`;
        }
    }

    debtModal.style.display = "block";
    modalAmountInput.focus();
}

function closeModal() {
    debtModal.style.display = "none";
}

function toggleModalInstallmentInput(e) {
    modalInstallmentCountGroup.style.display = e.target.checked ? 'block' : 'none';
    if (e.target.checked) {
        modalInstallmentCountInput.setAttribute('required', 'true');
    } else {
        modalInstallmentCountInput.removeAttribute('required');
    }
}

function handleModalDebtSubmit(e) {
    e.preventDefault();
    const cardId = modalCardIdInput.value;
    const editingDebtId = modalEditingDebtIdInput.value;
    const amount = parseCurrencyInput(modalAmountInput.value);
    const isInstallment = modalIsInstallmentCheckbox.checked;
    const installmentCount = isInstallment ? parseInt(modalInstallmentCountInput.value) : 1;
    const currency = document.querySelector('input[name="currency"]:checked').value;

    if (editingDebtId) {
        updateDebt(editingDebtId, amount, isInstallment, installmentCount, currency);
    } else {
        addDebt(cardId, amount, isInstallment, installmentCount, '', currency);
    }
    closeModal();
}

function updateDebt(debtId, amount, isInstallment, installmentCount, currency) {
    const debtIndex = debts.findIndex(d => d.id === debtId);
    if (debtIndex === -1) return;

    const debt = debts[debtIndex];

    // Update fields
    debt.amount = amount;
    debt.isInstallment = isInstallment;
    debt.totalInstallments = installmentCount;
    debt.currency = currency;

    // If switching to installment, reset installment index to 1/N
    if (isInstallment) {
        debt.installmentIndex = 1;
        // Note: Complex installment logic (splitting into multiple debts) is simplified here for editing single item.
        // Ideally, editing a multi-installment debt should be restricted or handled more carefully.
        // For now, we assume editing changes the current single debt item's properties.
    }

    saveDebts();
    renderDebts();
    renderDefinedCards();
}

function addDebt(cardId, amount, isInstallment, installmentCount, description = '', currency = 'TRY') {
    const card = myCards.find(c => c.id === cardId);
    if (!card) return;

    const monthlyAmount = amount / installmentCount;
    const today = new Date();
    let currentYear = today.getFullYear();
    let currentMonth = today.getMonth();
    const currentDay = today.getDate();

    if (currentDay > card.cutoffDay) {
        currentMonth++;
    }

    for (let i = 0; i < installmentCount; i++) {
        const newDebt = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            cardId: cardId,
            amount: monthlyAmount,
            currency: currency,
            isPaid: false,
            isInstallment: isInstallment,
            installmentIndex: i + 1,
            totalInstallments: installmentCount,
            monthOffset: i,
            baseMonth: currentMonth,
            baseYear: currentYear,
            createdAt: new Date().toISOString(),
            description: description
        };
        debts.push(newDebt);
    }

    saveDebts();
    renderDebts();
    renderDefinedCards(); // Limit uyarısını güncellemek için
}

function getCurrencySymbol(currency) {
    if (currency === 'USD') return '$';
    if (currency === 'EUR') return '€';
    return '₺';
}

// --- Debt Management Logic ---
function calculateDueDate(cutoffDay, monthOffset, baseMonth, baseYear) {
    let targetMonth = baseMonth + monthOffset;
    let targetYear = baseYear;

    while (targetMonth > 11) {
        targetMonth -= 12;
        targetYear++;
    }

    const cutoffDate = new Date(targetYear, targetMonth, cutoffDay);
    const dueDate = new Date(cutoffDate);
    dueDate.setDate(dueDate.getDate() + 10);

    const dayOfWeek = dueDate.getDay();
    if (dayOfWeek === 0) dueDate.setDate(dueDate.getDate() + 1);
    else if (dayOfWeek === 6) dueDate.setDate(dueDate.getDate() + 2);

    return dueDate;
}

function getDaysLeft(dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diffTime = due - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function deleteDebt(id) {
    const debt = debts.find(d => d.id === id);
    if (!debt) return;

    const currencySymbol = getCurrencySymbol(debt.currency || 'TRY');
    const formattedAmount = debt.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 });
    const message = `${formattedAmount} ${currencySymbol} tutarındaki borç kaydını silmek istediğinize emin misiniz?`;

    showConfirmModal(message, () => {
        debts = debts.filter(d => d.id !== id);
        saveDebts();
        renderDebts();
        renderHistory();
        renderDefinedCards(); // Limit güncelle
    });
}

// Sidebar Elements - Moved to top
// const sidebar = document.getElementById('sidebar');
// const sidebarOverlay = document.getElementById('sidebar-overlay');
// const menuToggleBtn = document.getElementById('menu-toggle-btn');
// const sidebarHistoryList = document.getElementById('sidebar-history-list');
// const historyMonthFilter = document.getElementById('history-month-filter');

// Sidebar Event Listeners
// Hamburger button click is now handled via onclick attribute in HTML
// menuToggleBtn.addEventListener('click', toggleSidebar);
historyMonthFilter.addEventListener('change', () => renderSidebarHistory(historyMonthFilter.value));

function toggleSidebar(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    if (typeof showDebug === 'function') {
        showDebug('Butona Basıldı: ' + (sidebar.classList.contains('open') ? 'Kapatılıyor' : 'Açılıyor'));
    }

    if (sidebar.classList.contains('open')) {
        closeSidebar();
    } else {
        openSidebar();
    }
}

window.toggleSidebar = toggleSidebar;

function openSidebar() {
    sidebar.classList.add('open');
    sidebarOverlay.classList.add('show');
    if (menuToggleBtn) {
        menuToggleBtn.classList.add('is-active'); // Transform to X
        menuToggleBtn.innerHTML = '&times;'; // Change to X visually
        menuToggleBtn.style.fontSize = '32px'; // Adjust size for X
    }
    updateMonthFilterOptions();
    renderSidebarHistory();
}

function closeSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('show');
    if (menuToggleBtn) {
        menuToggleBtn.classList.remove('is-active'); // Revert to Hamburger
        menuToggleBtn.innerHTML = '&#9776;'; // Change back to Hamburger
        menuToggleBtn.style.fontSize = '28px'; // Reset size
    }
}

window.closeSidebar = closeSidebar;

function updateMonthFilterOptions() {
    const paidDebts = debts.filter(d => d.isPaid);
    const months = new Set();

    paidDebts.forEach(debt => {
        const date = new Date(debt.paidAt || debt.createdAt);
        const key = date.toLocaleString('tr-TR', { month: 'long', year: 'numeric' });
        months.add(key);
    });

    // Save current selection
    const currentSelection = historyMonthFilter.value;

    // Reset options
    historyMonthFilter.innerHTML = '<option value="all">Tüm Zamanlar</option>';

    // Add months
    months.forEach(month => {
        const option = document.createElement('option');
        option.value = month;
        option.textContent = month;
        historyMonthFilter.appendChild(option);
    });

    // Restore selection if it still exists
    if (months.has(currentSelection)) {
        historyMonthFilter.value = currentSelection;
    }
}

function renderSidebarHistory(filterMonth = 'all') {
    sidebarHistoryList.innerHTML = '';

    if (myCards.length === 0) {
        sidebarHistoryList.innerHTML = '<p style="text-align:center; color:#6B7280; margin-top: 20px;">Lütfen önce kart ekleyiniz.</p>';
        return;
    }

    const paidDebts = debts.filter(d => d.isPaid);

    // Sort by payment date (paidAt) or creation date (createdAt) descending
    const sortedDebts = [...paidDebts].sort((a, b) => {
        const dateA = new Date(a.paidAt || a.createdAt);
        const dateB = new Date(b.paidAt || b.createdAt);
        return dateB - dateA;
    });

    if (sortedDebts.length === 0) {
        sidebarHistoryList.innerHTML = '<p style="text-align:center; color:#6B7280;">Henüz ödeme geçmişi yok.</p>';
        return;
    }

    // Filter debts based on the selected month for total calculation
    const filteredForTotal = sortedDebts.filter(debt => {
        if (filterMonth === 'all') return true;
        const date = new Date(debt.paidAt || debt.createdAt);
        const key = date.toLocaleString('tr-TR', { month: 'long', year: 'numeric' });
        return key === filterMonth;
    });

    // Calculate Totals by Currency
    const totals = {};
    filteredForTotal.forEach(h => {
        const currency = h.currency || 'TRY';
        if (!totals[currency]) totals[currency] = 0;
        totals[currency] += h.amount;
    });

    const totalStr = Object.keys(totals).map(curr => {
        return `${totals[curr].toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${getCurrencySymbol(curr)}`;
    }).join(' + ');

    if (totalStr) {
        const totalDiv = document.createElement('div');
        totalDiv.style.padding = '12px';
        totalDiv.style.marginBottom = '16px';
        totalDiv.style.backgroundColor = 'rgba(220, 38, 38, 0.1)'; // Light red bg
        totalDiv.style.borderRadius = '12px';
        totalDiv.style.color = '#DC2626';
        totalDiv.style.fontWeight = 'bold';
        totalDiv.style.textAlign = 'center';
        totalDiv.innerHTML = `Bu Ay Toplam: ${totalStr}`;
        sidebarHistoryList.appendChild(totalDiv);
    }

    // Group by Month-Year
    const grouped = {};
    sortedDebts.forEach(debt => {
        const date = new Date(debt.paidAt || debt.createdAt);
        const key = date.toLocaleString('tr-TR', { month: 'long', year: 'numeric' });

        // Filter check
        if (filterMonth !== 'all' && key !== filterMonth) return;

        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(debt);
    });

    // Check if empty after filter
    if (Object.keys(grouped).length === 0) {
        sidebarHistoryList.innerHTML = '<p style="text-align:center; color:#6B7280;">Bu ay için kayıt bulunamadı.</p>';
        return;
    }

    for (const [key, items] of Object.entries(grouped)) {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'history-group';

        const title = document.createElement('div');
        title.className = 'history-group-title';
        title.textContent = key;
        groupDiv.appendChild(title);

        items.forEach(debt => {
            const card = myCards.find(c => c.id === debt.cardId);
            const cardName = card ? card.bankName : 'Bilinmeyen Kart';

            // Determine status text
            let statusText = 'Tamamı Ödendi';
            let statusClass = 'status-full';

            if (debt.description && debt.description.includes('Asgari Ödeme')) {
                statusText = 'Asgari Ödendi';
                statusClass = 'status-min';
            }

            const itemDiv = document.createElement('div');
            itemDiv.className = 'history-item';
            itemDiv.innerHTML = `
                <div class="history-item-header" style="align-items: center;">
                    <div style="display: flex; flex-direction: column; gap: 2px;">
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <span class="history-card-name">${cardName}</span>
                            <span class="history-status ${statusClass}" style="font-size: 10px; padding: 2px 6px;">${statusText}</span>
                        </div>
                    </div>
                    <span class="history-amount">${debt.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${getCurrencySymbol(debt.currency || 'TRY')}</span>
                </div>
            `;
            groupDiv.appendChild(itemDiv);
        });

        sidebarHistoryList.appendChild(groupDiv);
    }
}

function togglePaid(id) {
    const debt = debts.find(d => d.id === id);
    if (debt) {
        debt.isPaid = !debt.isPaid;
        if (debt.isPaid) {
            debt.paidAt = new Date().toISOString();
        } else {
            delete debt.paidAt;
        }
        saveDebts();
        renderDebts();
        renderHistory();
        renderDefinedCards(); // Limit güncelle
    }
}

function payMinimum(id) {
    showConfirmModal('Bu borcun sadece asgari tutarını (%20) ödemek istediğinize emin misiniz?', () => {
        const debtIndex = debts.findIndex(d => d.id === id);
        if (debtIndex === -1) return;

        const debt = debts[debtIndex];
        const minAmount = debt.amount * 0.20;
        const remainingAmount = debt.amount - minAmount;

        // 1. Asgari tutar için ödenmiş yeni kayıt oluştur
        const paidDebt = {
            ...debt,
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            amount: minAmount,
            isPaid: true,
            paidAt: new Date().toISOString(), // Add paidAt
            description: (debt.description ? debt.description + ' - ' : '') + 'Asgari Ödeme',
            createdAt: new Date().toISOString(),
            currency: debt.currency || 'TRY'
        };

        // 2. Mevcut borcu güncelle (Kalan tutar)
        debt.amount = remainingAmount;

        debts.push(paidDebt);
        saveDebts();
        renderDebts();
        renderHistory();
        renderDefinedCards();
    });
}

function clearAllData() {
    showConfirmModal('TÜM verileri (Kartlar ve Borçlar) silmek istediğinize emin misiniz?', () => {
        localStorage.clear();
        myCards = [];
        debts = [];
        renderDefinedCards();
        renderDebts();
        renderHistory();
    });
}

function saveCards() { localStorage.setItem('myCards', JSON.stringify(myCards)); }
function saveDebts() { localStorage.setItem('debts', JSON.stringify(debts)); }

function renderDebts() {
    cardList.innerHTML = '';
    let totalDebtMap = { 'TRY': 0, 'USD': 0, 'EUR': 0 };

    // Sadece ödenmemişleri filtrele
    const unpaidDebts = debts.filter(d => !d.isPaid);

    // Tarihe göre sırala
    const sortedDebts = [...unpaidDebts].sort((a, b) => {
        const cardA = myCards.find(c => c.id === a.cardId);
        const cardB = myCards.find(c => c.id === b.cardId);
        if (!cardA || !cardB) return 0;

        const dateA = calculateDueDate(cardA.cutoffDay, a.monthOffset, a.baseMonth, a.baseYear);
        const dateB = calculateDueDate(cardB.cutoffDay, b.monthOffset, b.baseMonth, b.baseYear);
        return dateA - dateB;
    });

    if (sortedDebts.length === 0) {
        cardList.innerHTML = '<p style="text-align:center; color:#6B7280; padding:20px;">Henüz ödenmemiş borcunuz bulunmuyor.</p>';
    }

    sortedDebts.forEach(debt => {
        const card = myCards.find(c => c.id === debt.cardId);
        if (!card) return;

        const currency = debt.currency || 'TRY';
        totalDebtMap[currency] = (totalDebtMap[currency] || 0) + debt.amount;
        const currencySymbol = getCurrencySymbol(currency);

        const dueDate = calculateDueDate(card.cutoffDay, debt.monthOffset, debt.baseMonth, debt.baseYear);
        const daysLeft = getDaysLeft(dueDate);
        const minPayment = debt.amount * 0.20;

        let statusClass = 'safe';
        let statusText = `(${daysLeft} gün kaldı)`;

        if (daysLeft < 0) {
            statusClass = 'urgent';
            statusText = `(${Math.abs(daysLeft)} gün gecikti!)`;
        } else if (daysLeft <= 3) {
            statusClass = 'urgent';
        } else if (daysLeft <= 7) {
            statusClass = 'warning';
        }

        const installmentInfo = debt.isInstallment
            ? `<span style="font-size:12px; background:#EEF2FF; padding:2px 6px; border-radius:4px; color:#4F46E5;">Taksit: ${debt.installmentIndex}/${debt.totalInstallments}</span>`
            : '';

        const descriptionInfo = debt.description
            ? `<span style="font-size:13px; color:#6B7280; font-weight:normal; margin-left:6px;">${debt.description}</span>`
            : '';

        const div = document.createElement('div');
        div.className = `card-item`;
        div.innerHTML = `
            <div class="card-header">
                <span class="bank-name">${card.bankName} ${installmentInfo} ${descriptionInfo}</span>
                <span class="card-amount">${debt.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${currencySymbol}</span>
            </div>
            <div class="card-details">
                <div class="due-date ${statusClass}">
                    <span>Son Ödeme: ${dueDate.toLocaleDateString('tr-TR')}</span>
                    <span>${statusText}</span>
                </div>
                <div class="min-payment">Asgari Ödeme (%20): ${minPayment.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${currencySymbol}</div>
            </div>
            <div class="card-actions">
                <div class="payment-actions">
                    <button class="btn-pay-full" onclick="togglePaid('${debt.id}')">Tamamını Öde</button>
                    <button class="btn-pay-min" onclick="payMinimum('${debt.id}')">Asgari Öde (%20)</button>
                </div>
                <button class="btn-delete" onclick="openDebtModal('${card.id}', '${debt.id}')" style="background:none; border:none; font-size:16px; cursor:pointer; margin-right:5px;">✏️</button>
                <button class="btn-delete" onclick="deleteDebt('${debt.id}')">🗑️</button>
            </div>
        `;
        cardList.appendChild(div);
    });

    const totalDebtDisplay = document.getElementById('total-debt');
    if (totalDebtDisplay) {
        const parts = [];
        if (totalDebtMap['TRY'] > 0) parts.push(`${totalDebtMap['TRY'].toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺`);
        if (totalDebtMap['USD'] > 0) parts.push(`${totalDebtMap['USD'].toLocaleString('tr-TR', { minimumFractionDigits: 2 })} $`);
        if (totalDebtMap['EUR'] > 0) parts.push(`${totalDebtMap['EUR'].toLocaleString('tr-TR', { minimumFractionDigits: 2 })} €`);

        totalDebtDisplay.textContent = parts.length > 0 ? parts.join(' + ') : '0.00 ₺';
    }
}

function renderHistory() {
    historyList.innerHTML = '';

    // Sadece ödenmişleri filtrele
    const paidDebts = debts.filter(d => d.isPaid);

    // Tarihe göre sırala (Yeniden eskiye)
    const sortedDebts = [...paidDebts].sort((a, b) => {
        const cardA = myCards.find(c => c.id === a.cardId);
        const cardB = myCards.find(c => c.id === b.cardId);
        if (!cardA || !cardB) return 0;

        const dateA = calculateDueDate(cardA.cutoffDay, a.monthOffset, a.baseMonth, a.baseYear);
        const dateB = calculateDueDate(cardB.cutoffDay, b.monthOffset, b.baseMonth, b.baseYear);
        return dateB - dateA; // Yeniden eskiye
    });

    if (sortedDebts.length === 0) {
        historyList.innerHTML = '<p style="text-align:center; color:#6B7280; padding:20px;">Henüz ödenmiş borç bulunmuyor.</p>';
        return;
    }

    sortedDebts.forEach(debt => {
        const card = myCards.find(c => c.id === debt.cardId);
        if (!card) return;

        const dueDate = calculateDueDate(card.cutoffDay, debt.monthOffset, debt.baseMonth, debt.baseYear);
        const installmentInfo = debt.isInstallment
            ? `<span style="font-size:12px; background:#EEF2FF; padding:2px 6px; border-radius:4px; color:#4F46E5;">Taksit: ${debt.installmentIndex}/${debt.totalInstallments}</span>`
            : '';

        const descriptionInfo = debt.description
            ? `<span style="font-size:13px; color:#6B7280; font-weight:normal; margin-left:6px;">${debt.description}</span>`
            : '';

        const div = document.createElement('div');
        div.className = `card-item paid`;
        div.innerHTML = `
            <div class="card-header">
                <span class="bank-name">${card.bankName} ${installmentInfo} ${descriptionInfo}</span>
                <span class="card-amount">${debt.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${getCurrencySymbol(debt.currency || 'TRY')}</span>
            </div>
            <div class="card-details">
                <div class="due-date safe">
                    <span>Son Ödeme: ${dueDate.toLocaleDateString('tr-TR')}</span>
                    <span>(Ödendi)</span>
                </div>
            </div>
            <div class="card-actions">
                <label class="check-paid">
                    <input type="checkbox" checked onchange="togglePaid('${debt.id}')">
                    Ödendi (Geri Al)
                </label>
                <button class="btn-delete" onclick="deleteDebt('${debt.id}')">🗑️</button>
            </div>
        `;
        historyList.appendChild(div);
    });
}
