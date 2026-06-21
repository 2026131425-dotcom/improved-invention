// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker registered successfully:', reg.scope))
            .catch(err => console.log('Service Worker registration failed:', err));
    });
}

// ==========================================
// STATE MANAGEMENT & LOCAL STORAGE
// ==========================================
let goals = [];
let activeGoalId = null;
let profile = {
    name: '사용자',
    dept: '소속 없음',
    avatar: 'U'
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadProfile();
    renderProfile();
    loadData();
    initUI();
    initProfileModal();
    lucide.createIcons();
});

// Load profile from localStorage
function loadProfile() {
    const savedProfile = localStorage.getItem('savings_profile');
    if (savedProfile) {
        try {
            profile = JSON.parse(savedProfile);
        } catch (e) {
            console.error('Error parsing profile data:', e);
        }
    } else {
        // Set default profile if none exists
        profile = {
            name: '사용자',
            dept: '대학생',
            avatar: 'U'
        };
        saveProfile();
    }
}

// Save profile to localStorage
function saveProfile() {
    localStorage.setItem('savings_profile', JSON.stringify(profile));
}

// Render profile to UI
function renderProfile() {
    document.getElementById('displayDept').textContent = profile.dept;
    document.getElementById('displayName').textContent = profile.name;
    document.getElementById('displayAvatar').textContent = profile.avatar;
}

// Load data from localStorage
function loadData() {
    const savedGoals = localStorage.getItem('savings_goals');
    if (savedGoals) {
        try {
            goals = JSON.parse(savedGoals);
        } catch (e) {
            console.error('Error parsing local storage data:', e);
            goals = [];
        }
    } else {
        // Load default mockup goal if empty for nice first impression
        goals = [
            {
                id: 'mock-1',
                title: '여름 휴가 일본 여행 ✈️',
                category: 'travel',
                targetAmount: 1500000,
                currentAmount: 600000,
                monthlySavings: 300000,
                history: [
                    { id: 'h-1', amount: 400000, note: '초기 보유 금액', date: '2026-05-10 14:00' },
                    { id: 'h-2', amount: 200000, note: '5월 주말 알바비', date: '2026-05-25 18:30' }
                ]
            },
            {
                id: 'mock-2',
                title: '맥북 에어 M3 구매 💻',
                category: 'tech',
                targetAmount: 1600000,
                currentAmount: 400000,
                monthlySavings: 200000,
                history: [
                    { id: 'h-3', amount: 400000, note: '당근마켓 태블릿 판매', date: '2026-06-01 12:15' }
                ]
            }
        ];
        saveData();
    }
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('savings_goals', JSON.stringify(goals));
}

// ==========================================
// FORMATTING HELPERS
// ==========================================

// Format number to Korean Won (e.g. 1,000,000원)
function formatKRW(amount) {
    return new Intl.NumberFormat('ko-KR').format(amount) + '원';
}

// Convert numbers to Korean words dynamically (e.g., 1200000 -> 120만 원)
function convertToKoreanWord(num) {
    if (num === null || num === undefined || isNaN(num) || num <= 0) return '0원';
    
    const eok = Math.floor(num / 100000000);
    const man = Math.floor((num % 100000000) / 10000);
    const won = num % 10000;
    
    let result = '';
    if (eok > 0) result += eok + '억 ';
    if (man > 0) result += man + '만 ';
    if (won > 0) result += won;
    
    return result.trim() + '원';
}

// Category mappings for badges/icons
const categoryMap = {
    travel: { label: '✈️ 여행/레저', badgeClass: 'badge-travel' },
    tech: { label: '💻 IT/전자기기', badgeClass: 'badge-tech' },
    tuition: { label: '🎓 등록금/학업', badgeClass: 'badge-tuition' },
    living: { label: '🍔 생활비/비상금', badgeClass: 'badge-living' },
    shopping: { label: '🛒 쇼핑/뷰티', badgeClass: 'badge-shopping' },
    etc: { label: '📂 기타', badgeClass: 'badge-etc' }
};

// Date formatter (YYYY-MM-DD HH:mm)
function getFormattedDateTime() {
    const d = new Date();
    const pad = (n) => n < 10 ? '0' + n : n;
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ==========================================
// UI INITIALIZATION & EVENT LISTENERS
// ==========================================
function initUI() {
    const goalForm = document.getElementById('goalForm');
    const targetAmountInput = document.getElementById('targetAmount');
    const currentAmountInput = document.getElementById('currentAmount');
    const monthlySavingsInput = document.getElementById('monthlySavings');
    
    // Live Korean Word Preview under input fields
    targetAmountInput.addEventListener('input', (e) => {
        document.getElementById('targetHelper').textContent = convertToKoreanWord(parseInt(e.target.value) || 0);
    });
    currentAmountInput.addEventListener('input', (e) => {
        document.getElementById('currentHelper').textContent = convertToKoreanWord(parseInt(e.target.value) || 0);
    });
    monthlySavingsInput.addEventListener('input', (e) => {
        document.getElementById('monthlyHelper').textContent = convertToKoreanWord(parseInt(e.target.value) || 0);
    });

    // Form submit for adding a goal
    goalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addNewGoal();
    });

    // Quick Deposit Buttons
    document.querySelectorAll('.quick-add-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const amt = parseInt(e.target.dataset.amount);
            addTransaction(amt, '간편 추가 저축');
        });
    });

    // Custom Deposit button
    document.getElementById('customDepositBtn').addEventListener('click', () => {
        const amtInput = document.getElementById('customDepositAmount');
        const noteInput = document.getElementById('customDepositNote');
        const amt = parseInt(amtInput.value);
        const note = noteInput.value.trim() || '추가 저축';

        if (isNaN(amt) || amt <= 0) {
            alert('올바른 저축 금액을 입력해 주세요.');
            return;
        }

        addTransaction(amt, note);
        amtInput.value = '';
        noteInput.value = '';
    });

    // Delete Goal button
    document.getElementById('deleteGoalBtn').addEventListener('click', () => {
        if (!activeGoalId) return;
        if (confirm('이 저축 목표를 정말 삭제하시겠습니까? 관련 내역도 모두 삭제됩니다.')) {
            deleteGoal(activeGoalId);
        }
    });

    // Dynamic list click delegation
    document.getElementById('goalsContainer').addEventListener('click', (e) => {
        const card = e.target.closest('.goal-card');
        if (card) {
            selectGoal(card.dataset.id);
        }
    });

    // Render components
    renderDashboard();
}

// ==========================================
// CORE CRUD FUNCTIONS
// ==========================================

// Add goal
function addNewGoal() {
    const title = document.getElementById('goalTitle').value.trim();
    const category = document.getElementById('category').value;
    const targetAmount = parseInt(document.getElementById('targetAmount').value);
    const currentAmount = parseInt(document.getElementById('currentAmount').value) || 0;
    const monthlySavings = parseInt(document.getElementById('monthlySavings').value);

    // Form validation checks
    if (currentAmount > targetAmount) {
        alert('현재 보유 금액이 목표 금액보다 클 수 없습니다.');
        return;
    }
    if (monthlySavings < 0) {
        alert('월 저축액은 0원 이상이어야 합니다.');
        return;
    }

    const newGoal = {
        id: 'goal-' + Date.now(),
        title: title,
        category: category,
        targetAmount: targetAmount,
        currentAmount: currentAmount,
        monthlySavings: monthlySavings,
        history: []
    };

    // If starting with initial balance, create first history log
    if (currentAmount > 0) {
        newGoal.history.push({
            id: 'h-' + Date.now(),
            amount: currentAmount,
            note: '초기 보유 금액',
            date: getFormattedDateTime()
        });
    }

    goals.push(newGoal);
    saveData();
    
    // Reset form
    document.getElementById('goalForm').reset();
    document.getElementById('targetHelper').textContent = '0원';
    document.getElementById('currentHelper').textContent = '0원';
    document.getElementById('monthlyHelper').textContent = '0원';

    renderDashboard();
    
    // Auto-select the newly created goal
    selectGoal(newGoal.id);
}

// Delete goal
function deleteGoal(id) {
    goals = goals.filter(g => g.id !== id);
    saveData();
    if (activeGoalId === id) {
        activeGoalId = null;
    }
    renderDashboard();
}

// Add transaction (deposit money to goal)
function addTransaction(amount, note) {
    if (!activeGoalId) return;
    const goal = goals.find(g => g.id === activeGoalId);
    if (!goal) return;

    // Check boundary
    const isCompletedBefore = goal.currentAmount >= goal.targetAmount;
    
    goal.currentAmount += amount;
    goal.history.unshift({
        id: 'h-' + Date.now(),
        amount: amount,
        note: note,
        date: getFormattedDateTime()
    });

    saveData();
    renderDashboard();

    // Trigger visual confetti celebration if goal newly reaches 100%
    const isCompletedAfter = goal.currentAmount >= goal.targetAmount;
    if (!isCompletedBefore && isCompletedAfter) {
        triggerConfetti();
    }
}

// Delete specific transaction from log
function deleteTransaction(historyId) {
    if (!activeGoalId) return;
    const goal = goals.find(g => g.id === activeGoalId);
    if (!goal) return;

    const histIndex = goal.history.findIndex(h => h.id === historyId);
    if (histIndex === -1) return;

    // Subtract amount from current savings
    const deductedAmount = goal.history[histIndex].amount;
    goal.currentAmount = Math.max(0, goal.currentAmount - deductedAmount);
    
    goal.history.splice(histIndex, 1);
    
    saveData();
    renderDashboard();
}

// Set active goal and refresh details
function selectGoal(id) {
    activeGoalId = id;
    
    // Update active visual border in sidebar
    document.querySelectorAll('.goal-card').forEach(card => {
        if (card.dataset.id === id) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });

    renderGoalDetail();
}

// ==========================================
// RENDERING AND DYNAMIC UPDATE LOGIC
// ==========================================

// Render overall elements
function renderDashboard() {
    renderGlobalStats();
    renderGoalsList();
    renderGoalDetail(); // refreshes detailed view if active
}

// Top dashboard brief stats
function renderGlobalStats() {
    const totalGoals = goals.length;
    let totalSaved = 0;
    let averageProgressSum = 0;

    goals.forEach(g => {
        totalSaved += g.currentAmount;
        const progress = Math.min(100, (g.currentAmount / g.targetAmount) * 100);
        averageProgressSum += progress;
    });

    const avgProgress = totalGoals > 0 ? Math.round(averageProgressSum / totalGoals) : 0;

    document.getElementById('totalGoalsCount').textContent = totalGoals + '개';
    document.getElementById('totalSavedAmount').textContent = formatKRW(totalSaved);
    document.getElementById('averageProgress').textContent = avgProgress + '%';
}

// Render goal list in sidebar
function renderGoalsList() {
    const container = document.getElementById('goalsContainer');
    container.innerHTML = '';

    if (goals.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="piggy-bank" class="empty-icon"></i>
                <p>등록된 저축 목표가 없습니다.<br>상단의 폼을 작성하여 목표를 세워보세요!</p>
            </div>`;
        lucide.createIcons();
        return;
    }

    goals.forEach(goal => {
        const progressPercent = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
        const catData = categoryMap[goal.category] || categoryMap.etc;
        
        const card = document.createElement('div');
        card.className = `goal-card ${goal.id === activeGoalId ? 'active' : ''} ${progressPercent >= 100 ? 'completed-badge' : ''}`;
        card.dataset.id = goal.id;

        card.innerHTML = `
            <div class="goal-card-top">
                <div class="card-title-area">
                    <h3>${escapeHtml(goal.title)}</h3>
                    <span class="goal-target-num">목표: ${formatKRW(goal.targetAmount)}</span>
                </div>
                <span class="category-mini-badge ${catData.badgeClass}">${catData.label}</span>
            </div>
            <div class="card-progress-wrapper">
                <div class="card-progress-stats">
                    <span class="card-percent">${progressPercent}%</span>
                    <span class="text-muted" style="font-size: 0.7rem;">현재: ${formatKRW(goal.currentAmount)}</span>
                </div>
                <div class="card-progress-outer">
                    <div class="card-progress-inner" style="width: ${progressPercent}%"></div>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

// Render selected goal detailed analysis
function renderGoalDetail() {
    const detailContent = document.getElementById('detailContent');
    const placeholder = document.querySelector('.detail-placeholder');

    if (!activeGoalId || goals.length === 0) {
        detailContent.classList.add('hidden');
        placeholder.classList.remove('hidden');
        return;
    }

    const goal = goals.find(g => g.id === activeGoalId);
    if (!goal) {
        activeGoalId = null;
        detailContent.classList.add('hidden');
        placeholder.classList.remove('hidden');
        return;
    }

    // Show details, hide placeholder
    placeholder.classList.add('hidden');
    detailContent.classList.remove('hidden');

    // Basic texts
    document.getElementById('detailGoalTitle').textContent = goal.title;
    
    // Category Badge
    const catData = categoryMap[goal.category] || categoryMap.etc;
    const badge = document.getElementById('detailCategoryBadge');
    badge.textContent = catData.label;
    badge.className = `category-badge ${catData.badgeClass}`;

    // Calculations
    const target = goal.targetAmount;
    const current = goal.currentAmount;
    const monthly = goal.monthlySavings;
    const remaining = Math.max(0, target - current);
    
    const progressPercent = Math.min(100, Math.round((current / target) * 100));

    // Update circular progress SVG
    const circle = document.getElementById('detailProgressCircle');
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    
    // stroke-dasharray and stroke-dashoffset formulas
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    const offset = circumference - (progressPercent / 100) * circumference;
    circle.style.strokeDashoffset = offset;

    // Detailed Projection Outputs
    document.getElementById('detailProgressPercent').textContent = progressPercent + '%';
    document.getElementById('detailTargetAmount').textContent = formatKRW(target);
    document.getElementById('detailCurrentAmount').textContent = formatKRW(current);
    document.getElementById('detailMonthlySavings').textContent = monthly > 0 ? formatKRW(monthly) + ' / 월' : '미설정';
    document.getElementById('detailRemainingAmount').textContent = formatKRW(remaining);

    // Predict completion target month
    const resultCard = document.getElementById('simulatorResultCard');
    const headline = document.getElementById('forecastHeadline');
    const dateEstimate = document.getElementById('forecastDateEstimate');

    if (current >= target) {
        resultCard.className = 'simulation-alert-card completed';
        headline.innerHTML = '🎉 축하합니다! 목표를 100% 달성했습니다!';
        dateEstimate.textContent = '모든 자금이 모였습니다. 계획한 목표를 실행에 옮겨보세요!';
    } else if (monthly <= 0) {
        resultCard.className = 'simulation-alert-card';
        headline.innerHTML = '월 저축 예정액을 입력해 주세요';
        dateEstimate.textContent = '저축 기간 시뮬레이션을 위해 월 예정액을 설정해 보세요.';
    } else {
        resultCard.className = 'simulation-alert-card';
        const monthsLeft = Math.ceil(remaining / monthly);
        headline.innerHTML = `앞으로 약 <strong style="color: #38bdf8; font-size: 1.1rem; font-family: 'Outfit';">${monthsLeft}개월</strong> 후에 목표를 달성할 수 있어요!`;
        
        // Calculate expected target month
        const targetDate = new Date();
        targetDate.setMonth(targetDate.getMonth() + monthsLeft);
        const year = targetDate.getFullYear();
        const monthVal = targetDate.getMonth() + 1;
        dateEstimate.textContent = `달성 예상 시기: ${year}년 ${monthVal}월 예정`;
    }

    // Render Transaction logs
    const historyList = document.getElementById('historyList');
    historyList.innerHTML = '';

    if (goal.history.length === 0) {
        historyList.innerHTML = '<div class="history-empty">아직 추가된 저축 내역이 없습니다.</div>';
        return;
    }

    goal.history.forEach(hist => {
        const div = document.createElement('div');
        div.className = 'history-item';
        
        const isInitial = hist.note === '초기 보유 금액';
        
        div.innerHTML = `
            <div class="hist-left">
                <span class="hist-dot ${isInitial ? 'initial' : ''}"></span>
                <div>
                    <span class="hist-note">${escapeHtml(hist.note)}</span>
                    <div class="hist-date">${hist.date}</div>
                </div>
            </div>
            <div class="hist-right">
                <span class="hist-amount ${isInitial ? 'initial' : ''}">+ ${formatKRW(hist.amount)}</span>
                <button class="btn-delete-history" data-hist-id="${hist.id}" title="기록 삭제">
                    <i data-lucide="x"></i>
                </button>
            </div>
        `;

        // Event listener for delete history button
        div.querySelector('.btn-delete-history').addEventListener('click', (e) => {
            e.stopPropagation();
            const histId = e.currentTarget.dataset.histId;
            if (confirm('이 저축 기록을 삭제하시겠습니까? 현재 저축액도 차감됩니다.')) {
                deleteTransaction(histId);
            }
        });

        historyList.appendChild(div);
    });
    
    lucide.createIcons();
}

// Helper to escape HTML characters
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Celebrate with confetti explosion
function triggerConfetti() {
    if (typeof confetti === 'function') {
        // First blast
        confetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.6 }
        });
        
        // Second delayed side blasts for richness
        setTimeout(() => {
            confetti({
                particleCount: 50,
                angle: 60,
                spread: 55,
                origin: { x: 0 }
            });
        }, 250);
        
        setTimeout(() => {
            confetti({
                particleCount: 50,
                angle: 120,
                spread: 55,
                origin: { x: 1 }
            });
        }, 250);
    }
}

// Initialize Profile Settings Modal events
function initProfileModal() {
    const userProfileBtn = document.getElementById('userProfileBtn');
    const profileModal = document.getElementById('profileModal');
    const closeProfileModal = document.getElementById('closeProfileModal');
    const profileModalOverlay = document.getElementById('profileModalOverlay');
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    
    const editDept = document.getElementById('editDept');
    const editName = document.getElementById('editName');
    const editAvatar = document.getElementById('editAvatar');

    // Open modal
    userProfileBtn.addEventListener('click', () => {
        editDept.value = profile.dept;
        editName.value = profile.name;
        editAvatar.value = profile.avatar;
        profileModal.classList.remove('hidden');
    });

    // Close modal
    const closeModal = () => {
        profileModal.classList.add('hidden');
    };

    closeProfileModal.addEventListener('click', closeModal);
    profileModalOverlay.addEventListener('click', closeModal);

    // Save profile
    saveProfileBtn.addEventListener('click', () => {
        const deptVal = editDept.value.trim();
        const nameVal = editName.value.trim();
        const avatarVal = editAvatar.value.trim();

        if (!nameVal) {
            alert('이름을 입력해 주세요.');
            return;
        }
        if (!avatarVal) {
            alert('아바타 이니셜을 입력해 주세요.');
            return;
        }

        profile.dept = deptVal || '소속 없음';
        profile.name = nameVal;
        profile.avatar = avatarVal.toUpperCase();

        saveProfile();
        renderProfile();
        closeModal();
    });
}
