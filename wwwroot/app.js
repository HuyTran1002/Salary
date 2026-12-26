// UI Elements
const screens = {
    login: document.getElementById('loginScreen'),
    register: document.getElementById('registerScreen'),
    profile: document.getElementById('profileScreen'),
    main: document.getElementById('mainScreen')
};

const loginBtn = document.getElementById('btnLogin');
const logoutBtn = document.getElementById('btnLogout');
const calcBtn = document.getElementById('btnCalculate');
const usernameInput = document.getElementById('usernameInput');
const loginError = document.getElementById('loginError');
const welcomeText = document.getElementById('welcomeText');

// Register & Profile Elements
const btnRegister = document.getElementById('btnRegister');
const btnCancelReg = document.getElementById('btnCancelReg');
const regError = document.getElementById('regError');

const btnSaveProfile = document.getElementById('btnSaveProfile');
const btnCancelProfile = document.getElementById('btnCancelProfile');
const profError = document.getElementById('profError');

// Inputs mapping
const inputs = {
    month: document.getElementById('month'),
    year: document.getElementById('year'),
    workingDays: document.getElementById('workingDays'),
    basicSalary: document.getElementById('basicSalary'),
    mealAllowance: document.getElementById('mealAllowance'),
    travelAllowance: document.getElementById('travelAllowance'),
    housingAllowance: document.getElementById('housingAllowance'),
    otherBonus: document.getElementById('otherBonus'),
    alDaysOff: document.getElementById('alDaysOff'),
    slDaysOff: document.getElementById('slDaysOff'),
    overtime15x: document.getElementById('overtime15x'),
    overtime2x: document.getElementById('overtime2x'),
    overtime3x: document.getElementById('overtime3x'),
    otDays8: document.getElementById('otDays8'),
    otDays12: document.getElementById('otDays12'),
    attendanceIncentive: document.getElementById('attendanceIncentive'),
    certificateBonus: document.getElementById('certificateBonus'),
    performanceBonus: document.getElementById('performanceBonus'),
    insurancePercent: document.getElementById('insurancePercent'),
    taxThreshold: document.getElementById('taxThreshold'),
    midMonthSalaryToggle: document.getElementById('midMonthSalaryToggle'),
    oldBasicSalary: document.getElementById('oldBasicSalary'),
    newBasicSalary: document.getElementById('newBasicSalary'),
    alDaysOff1: document.getElementById('alDaysOff1'),
    slDaysOff1: document.getElementById('slDaysOff1'),
    alDaysOff2: document.getElementById('alDaysOff2'),
    slDaysOff2: document.getElementById('slDaysOff2'),
    overtime15x1: document.getElementById('overtime15x1'),
    overtime2x1: document.getElementById('overtime2x1'),
    overtime3x1: document.getElementById('overtime3x1'),
    overtime15x2: document.getElementById('overtime15x2'),
    overtime2x2: document.getElementById('overtime2x2'),
    overtime3x2: document.getElementById('overtime3x2')
};

// Outputs
const resGross = document.getElementById('resGross');
const resInsurance = document.getElementById('resInsurance');
const resTax = document.getElementById('resTax');
const resNet = document.getElementById('resNet');

let currentUser = null;

function getPayDateJS(year, month) {
    const lastDayDate = new Date(year, month, 0); // Ngày cuối cùng của tháng
    const dayOfWeek = lastDayDate.getDay(); // 0: CN, 6: T7
    if (dayOfWeek === 6) { // T7 -> chuyển lên T6
        lastDayDate.setDate(lastDayDate.getDate() - 1);
    } else if (dayOfWeek === 0) { // CN -> chuyển lên T6
        lastDayDate.setDate(lastDayDate.getDate() - 2);
    }
    return lastDayDate;
}

// Helper to determine default salary period based on company payday rule (end of month / Friday before weekend)
async function getDefaultPayrollPeriod() {
    try {
        const backend = getBackend();
        if (backend) {
            const resJson = await backend.GetCurrentPayrollPeriod();
            const res = JSON.parse(resJson);
            if (res.success && res.month && res.year) {
                return { month: res.month, year: res.year };
            }
        }
    } catch (e) {
        console.error("Lỗi lấy thời gian từ backend C#:", e);
    }
    const now = new Date();
    let month = now.getMonth() + 1;
    let year = now.getFullYear();
    const payDate = getPayDateJS(year, month);
    const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (todayZero > payDate) {
        month += 1;
        if (month > 12) {
            month = 1;
            year += 1;
        }
    }
    return { month, year };
}

// Utility to parse formatted numbers (e.g. 15,000,000 -> 15000000 or 1.5 -> 1.5)
function parseNumber(val) {
    if (typeof val === 'number') return val < 0 ? 0 : val;
    if (!val) return 0;
    let str = val.toString().trim();
    let num = parseFloat(str.replace(/,/g, '')) || 0;
    if (isNaN(num)) {
        num = parseFloat(str.replace(/,/g, '.')) || 0;
    }
    return num < 0 ? 0 : num;
}

function initNonNegativeInputs() {
    const sanitizeInput = (input, isBlur = false) => {
        let val = input.value;
        if (!val || val.trim() === "") {
            if (isBlur && input.id !== 'month' && input.id !== 'year') {
                input.value = input.classList.contains('currency-input') ? "0" : 0;
            }
            return;
        }

        if (val.includes('-') || parseNumber(val) < 0) {
            if (input.classList.contains('currency-input')) {
                let cleanVal = val.replace(/-/g, '');
                let num = parseNumber(cleanVal);
                input.value = num <= 0 ? "0" : formatCurrencyInput(num);
            } else {
                let num = parseFloat(val.replace(/,/g, '.'));
                input.value = (isNaN(num) || num < 0) ? 0 : num;
            }
        }
    };

    document.querySelectorAll('input[type="number"], input.currency-input').forEach(input => {
        // Prevent keydown of '-' key (minus sign)
        input.addEventListener('keydown', (e) => {
            if (e.key === '-' || e.key === 'Subtract') {
                e.preventDefault();
            }
        });

        input.addEventListener('input', function () { sanitizeInput(this, false); });
        input.addEventListener('change', function () { sanitizeInput(this, false); });
        input.addEventListener('blur', function () { sanitizeInput(this, true); });
    });
}

// Utility to format number as currency
function formatCurrencyInput(val) {
    if (val === undefined || val === null) return "";
    let str = val.toString().replace(/[^\d]/g, '');
    if (!str) return "";
    return str.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function setCursorByDigitCount(input, digitCount) {
    if (digitCount <= 0) {
        input.setSelectionRange(0, 0);
        return;
    }
    const val = input.value;
    let count = 0;
    let targetIndex = val.length;
    for (let i = 0; i < val.length; i++) {
        if (/\d/.test(val[i])) {
            count++;
            if (count === digitCount) {
                targetIndex = i + 1;
                break;
            }
        }
    }
    input.setSelectionRange(targetIndex, targetIndex);
}

function initCurrencyInputs() {
    document.querySelectorAll('.currency-input').forEach(input => {
        // Handle Backspace on commas
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Backspace') {
                const pos = this.selectionStart;
                if (pos > 0 && this.selectionEnd === pos) {
                    if (this.value[pos - 1] === ',') {
                        e.preventDefault();
                        const val = this.value;
                        const newVal = val.slice(0, pos - 2) + val.slice(pos);
                        const digitsBefore = (val.slice(0, pos - 2).match(/\d/g) || []).length;
                        this.value = formatCurrencyInput(newVal);
                        setCursorByDigitCount(this, digitsBefore);
                    }
                }
            }
        });

        // Format on type with precise digit-count cursor tracking
        input.addEventListener('input', function () {
            const val = this.value;
            const cursorPos = this.selectionStart;
            const digitsBeforeCursor = (val.slice(0, cursorPos).match(/\d/g) || []).length;

            this.value = formatCurrencyInput(val);
            setCursorByDigitCount(this, digitsBeforeCursor);
        });

        // Initial format
        input.value = formatCurrencyInput(input.value);
    });
}

// Auto/Manual Working Days Toggle Logic
const workingDaysModeToggle = document.getElementById('workingDaysModeToggle');
const workingDaysModeBadge = document.getElementById('workingDaysModeBadge');

const updateWorkingDaysToggleUI = () => {
    if (!workingDaysModeToggle || !workingDaysModeBadge) return;
    const isManual = workingDaysModeToggle.checked;

    if (isManual) {
        workingDaysModeBadge.textContent = 'MANUAL';
        workingDaysModeBadge.className = 'mode-badge mode-manual';
        inputs.workingDays.removeAttribute('readonly');
        inputs.workingDays.classList.remove('auto-mode');
        inputs.workingDays.classList.add('manual-mode');
    } else {
        workingDaysModeBadge.textContent = 'AUTO';
        workingDaysModeBadge.className = 'mode-badge mode-auto';
        inputs.workingDays.setAttribute('readonly', 'readonly');
        inputs.workingDays.classList.remove('manual-mode');
        inputs.workingDays.classList.add('auto-mode');
        calculateWorkingDays(true);
    }
};

if (workingDaysModeToggle) {
    workingDaysModeToggle.addEventListener('change', updateWorkingDaysToggleUI);
}

// Function to update the weekend days (Saturdays and Sundays) label
const updateWeekendDaysInfo = () => {
    const lblWeekend = document.getElementById('lblWeekendCount');
    if (!lblWeekend || !inputs.month || !inputs.year) return;
    const m = parseInt(inputs.month.value);
    const y = parseInt(inputs.year.value);
    if (!m || !y || m < 1 || m > 12) return;

    let startMonth = m === 1 ? 12 : m - 1;
    let startYear = m === 1 ? y - 1 : y;

    let start = new Date(startYear, startMonth - 1, 21);
    let end = new Date(y, m - 1, 20);

    let satCount = 0;
    let sunCount = 0;

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        let day = d.getDay();
        if (day === 6) satCount++;
        else if (day === 0) sunCount++;
    }
    let total = satCount + sunCount;
    let smStr = startMonth < 10 ? '0' + startMonth : startMonth;
    let mStr = m < 10 ? '0' + m : m;
    lblWeekend.innerHTML = `<div style="color: var(--text-muted); margin-bottom: 2px;">🗓️ T7 & CN kỳ này (21/${smStr} - 20/${mStr}):</div><div style="font-size: 0.82rem;"><strong style="color: #60a5fa;">${satCount} Thứ 7</strong>, <strong style="color: #f472b6;">${sunCount} Chủ Nhật</strong></div>`;
};

// Auto-calculate working days based on month and year (21st of prev to 20th of current)
const calculateWorkingDays = (force = false) => {
    updateWeekendDaysInfo();
    if (workingDaysModeToggle && workingDaysModeToggle.checked && !force) {
        return;
    }
    const m = parseInt(inputs.month.value);
    const y = parseInt(inputs.year.value);
    if (!m || !y || m < 1 || m > 12) return;

    let startMonth = m === 1 ? 12 : m - 1;
    let startYear = m === 1 ? y - 1 : y;

    let start = new Date(startYear, startMonth - 1, 21);
    let end = new Date(y, m - 1, 20);

    let days = 0;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        let day = d.getDay();
        if (day !== 0 && day !== 6) days++;
    }
    inputs.workingDays.value = days;
};

const handleMonthChange = (e) => {
    let val = parseInt(e.target.value);
    if (isNaN(val)) return;

    let currentYear = parseInt(inputs.year.value) || new Date().getFullYear();
    if (val > 12) {
        inputs.month.value = 1;
        inputs.year.value = currentYear + 1;
    } else if (val < 1) {
        inputs.month.value = 12;
        inputs.year.value = currentYear - 1;
    }
    calculateWorkingDays();
};

inputs.month.addEventListener('keydown', (e) => {
    let val = parseInt(inputs.month.value);
    let currentYear = parseInt(inputs.year.value) || new Date().getFullYear();

    if (e.key === 'ArrowUp' && val === 12) {
        e.preventDefault();
        inputs.month.value = 1;
        inputs.year.value = currentYear + 1;
        calculateWorkingDays();
    } else if (e.key === 'ArrowDown' && val === 1) {
        e.preventDefault();
        inputs.month.value = 12;
        inputs.year.value = currentYear - 1;
        calculateWorkingDays();
    }
});

inputs.month.addEventListener('change', handleMonthChange);
inputs.month.addEventListener('input', handleMonthChange);
inputs.year.addEventListener('change', () => calculateWorkingDays());
inputs.year.addEventListener('input', () => calculateWorkingDays());

function updateMidMonthLockState() {
    const isMidMonthActive = inputs.midMonthSalaryToggle && inputs.midMonthSalaryToggle.checked;
    const lockedInputs = [
        inputs.basicSalary,
        inputs.slDaysOff,
        inputs.overtime15x,
        inputs.overtime2x,
        inputs.overtime3x
    ];

    lockedInputs.forEach(input => {
        if (!input) return;
        if (isMidMonthActive) {
            input.readOnly = true;
            input.classList.add('auto-mode');
            input.style.cursor = 'not-allowed';
            input.style.opacity = '0.75';
            input.title = `🔒 Đã khóa: Thông số này được tính từ 2 mốc lương đan xen trong "Lương Cơ Bản ⚙️"`;
        } else {
            input.readOnly = false;
            input.classList.remove('auto-mode');
            input.style.cursor = '';
            input.style.opacity = '';
            input.title = '';
        }
    });

    if (isMidMonthActive) {
        const oldVal = inputs.oldBasicSalary && inputs.oldBasicSalary.value ? inputs.oldBasicSalary.value.trim() : (currentUser ? formatCurrencyInput(currentUser.BasicSalary || 0) : '0');
        const newVal = inputs.newBasicSalary && inputs.newBasicSalary.value ? inputs.newBasicSalary.value.trim() : (currentUser ? formatCurrencyInput(currentUser.BasicSalary || 0) : '0');

        let oldStr = oldVal.endsWith('₫') || oldVal.endsWith('VNĐ') ? oldVal : `${oldVal} ₫`;
        let newStr = newVal.endsWith('₫') || newVal.endsWith('VNĐ') ? newVal : `${newVal} ₫`;

        inputs.basicSalary.value = `${oldStr} ➔ ${newStr}`;

        const sl1 = inputs.slDaysOff1 ? parseNumber(inputs.slDaysOff1.value) : 0;
        const sl2 = inputs.slDaysOff2 ? parseNumber(inputs.slDaysOff2.value) : 0;
        inputs.slDaysOff.value = (sl1 + sl2).toString();

        const ot15_1 = inputs.overtime15x1 ? parseNumber(inputs.overtime15x1.value) : 0;
        const ot15_2 = inputs.overtime15x2 ? parseNumber(inputs.overtime15x2.value) : 0;
        inputs.overtime15x.value = (ot15_1 + ot15_2).toString();

        const ot20_1 = inputs.overtime2x1 ? parseNumber(inputs.overtime2x1.value) : 0;
        const ot20_2 = inputs.overtime2x2 ? parseNumber(inputs.overtime2x2.value) : 0;
        inputs.overtime2x.value = (ot20_1 + ot20_2).toString();

        const ot30_1 = inputs.overtime3x1 ? parseNumber(inputs.overtime3x1.value) : 0;
        const ot30_2 = inputs.overtime3x2 ? parseNumber(inputs.overtime3x2.value) : 0;
        inputs.overtime3x.value = (ot30_1 + ot30_2).toString();
    } else {
        if (currentUser && inputs.basicSalary) {
            inputs.basicSalary.value = formatCurrencyInput(currentUser.BasicSalary || 0);
        }
        if (inputs.slDaysOff) inputs.slDaysOff.value = currentUser && currentUser.SlDaysOff ? currentUser.SlDaysOff.toString() : "0";
        if (inputs.overtime15x) inputs.overtime15x.value = currentUser && currentUser.Overtime15x ? currentUser.Overtime15x.toString() : "0";
        if (inputs.overtime2x) inputs.overtime2x.value = currentUser && currentUser.Overtime2x ? currentUser.Overtime2x.toString() : "0";
        if (inputs.overtime3x) inputs.overtime3x.value = currentUser && currentUser.Overtime3x ? currentUser.Overtime3x.toString() : "0";
    }
}

// Mid-month salary increase toggle listener
if (inputs.midMonthSalaryToggle) {
    inputs.midMonthSalaryToggle.addEventListener('change', () => {
        const container = document.getElementById('midMonthSalaryContainer');
        if (container) {
            if (inputs.midMonthSalaryToggle.checked) {
                container.classList.remove('hidden');
                if (inputs.oldBasicSalary && !inputs.oldBasicSalary.value) inputs.oldBasicSalary.value = inputs.basicSalary.value;
                if (inputs.newBasicSalary && !inputs.newBasicSalary.value) inputs.newBasicSalary.value = inputs.basicSalary.value;
            } else {
                container.classList.add('hidden');
            }
        }
        updateMidMonthLockState();
    });
}

// Real-time sync from modal inputs to main screen locked inputs
const midMonthSubInputs = [
    inputs.oldBasicSalary, inputs.newBasicSalary,
    inputs.slDaysOff1, inputs.slDaysOff2,
    inputs.overtime15x1, inputs.overtime15x2,
    inputs.overtime2x1, inputs.overtime2x2,
    inputs.overtime3x1, inputs.overtime3x2
];
midMonthSubInputs.forEach(inp => {
    if (inp) {
        inp.addEventListener('input', updateMidMonthLockState);
        inp.addEventListener('change', updateMidMonthLockState);
    }
});

// Helpers
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

// Disable automatic browser scroll restoration on screen transitions
if ('scrollRestoration' in history) {
    try {
        history.scrollRestoration = 'manual';
    } catch (e) {}
}

const switchScreen = (screenName) => {
    const isMobile = window.innerWidth <= 900;
    
    // Đảm bảo cuộn sạch lên đầu trang (top = 0) ở tất cả các cấp container
    const resetScrollToTop = () => {
        try {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        } catch (e) {
            window.scrollTo(0, 0);
        }
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
        const target = screens[screenName];
        if (target) {
            target.scrollTop = 0;
            if (typeof target.scrollIntoView === 'function') {
                target.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
            }
        }
    };

    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }

    if (isMobile) {
        // Trên điện thoại: Ẩn ngay lập tức các màn hình cũ, kích hoạt màn hình mới để triệt tiêu độ trễ và lệch layout
        Object.values(screens).forEach(s => {
            if (s) {
                s.classList.remove('active');
                s.classList.add('hidden');
            }
        });
        if (screens[screenName]) {
            screens[screenName].classList.remove('hidden');
            screens[screenName].classList.add('active');
        }
        resetScrollToTop();
        if (typeof fitMobileViewport === 'function') fitMobileViewport();
        requestAnimationFrame(() => {
            resetScrollToTop();
            if (typeof fitMobileViewport === 'function') fitMobileViewport();
            setTimeout(resetScrollToTop, 40);
            setTimeout(resetScrollToTop, 120);
            setTimeout(resetScrollToTop, 250);
        });
    } else {
        // Trên PC: Giữ nguyên transition mượt mà 500ms không làm ảnh hưởng giao diện Desktop
        Object.values(screens).forEach(s => {
            if (s) s.classList.remove('active');
        });
        setTimeout(() => {
            Object.values(screens).forEach(s => {
                if (s) s.classList.add('hidden');
            });
            if (screens[screenName]) {
                screens[screenName].classList.remove('hidden');
                setTimeout(() => {
                    screens[screenName].classList.add('active');
                    resetScrollToTop();
                }, 50);
            }
        }, 500);
    }
};

function resetToDefaultTab() {
    const btns = document.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');
    btns.forEach(btn => {
        if (btn.getAttribute('data-tab') === 'tab-calc') {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    contents.forEach(content => {
        if (content.id === 'tab-calc') {
            content.classList.add('active');
        } else {
            content.classList.remove('active');
        }
    });
    const resultsPanel = document.getElementById('resultsPanel');
    if (resultsPanel) resultsPanel.style.display = '';

    if (typeof window.switchCalcSubtab === 'function') {
        window.switchCalcSubtab('catGroup2');
    }
}

// C# Interop wrapper & Mobile/Browser LocalBackend fallback
const getBackend = () => {
    if (window.chrome && window.chrome.webview && window.chrome.webview.hostObjects && window.chrome.webview.hostObjects.sync && window.chrome.webview.hostObjects.sync.backend) {
        return window.chrome.webview.hostObjects.sync.backend;
    }
    if (window.localBackend) {
        return window.localBackend;
    }
    return null;
};
window.getBackend = getBackend;

// Smart Short Name Formatter for compact screens
function formatShortName(fullName) {
    if (!fullName) return 'User';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) return fullName;
    if (parts.length === 2) return fullName;
    // Tên dài từ 3 từ trở lên: Ưu tiên tên chính (bỏ họ và tên lót dài)
    const lastTwo = parts.slice(-2).join(' ');
    if (lastTwo.length <= 11) return lastTwo;
    return parts[parts.length - 1];
}

function updateWelcomeUserDisplay(fullName) {
    if (!welcomeText) return;
    const rawName = fullName || 'User';
    welcomeText.title = `Tài khoản: ${rawName} (Bấm để xem/sửa Profile)`;
    const shortName = formatShortName(rawName);
    welcomeText.innerHTML = `
        <span class="user-greeting-prefix">Xin chào, </span><span class="user-name-full">${rawName}</span><span class="user-name-short">${shortName}</span> <span class="user-icon">👤</span>
    `;
}
window.updateWelcomeUserDisplay = updateWelcomeUserDisplay;

// Events
loginBtn.addEventListener('click', async () => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
    const username = usernameInput.value.trim();
    if (!username) {
        showError("Vui lòng nhập Username");
        return;
    }

    loginBtn.innerHTML = "Đang xử lý...";
    loginBtn.disabled = true;

    try {
        const backend = getBackend();
        if (backend) {
            const resultJson = await backend.Login(username);
            const result = JSON.parse(resultJson);

            if (result.success) {
                currentUser = result.user;
                window.currentUser = currentUser;
                window.currentUsername = currentUser.Username;
                updateWelcomeUserDisplay(currentUser.FullName || currentUser.Username);

                // Pre-fill default month & year based on payroll cutoff (21st to 20th next month)
                const defaultPeriod = await getDefaultPayrollPeriod();
                if (inputs.month) inputs.month.value = defaultPeriod.month;
                if (inputs.year) inputs.year.value = defaultPeriod.year;
                calculateWorkingDays();

                inputs.basicSalary.value = formatCurrencyInput(currentUser.BasicSalary || 0);
                inputs.mealAllowance.value = formatCurrencyInput(currentUser.MealAllowance || 0);
                inputs.travelAllowance.value = formatCurrencyInput(currentUser.TravelAllowance !== undefined && currentUser.TravelAllowance !== null && currentUser.TravelAllowance !== 0 ? currentUser.TravelAllowance : 195500);
                inputs.housingAllowance.value = formatCurrencyInput(currentUser.HousingAllowance || 0);
                inputs.otherBonus.value = formatCurrencyInput((currentUser.OtherBonus || 0) + (currentUser.Allowance || 0));

                inputs.alDaysOff.value = currentUser.AlDaysOff || 0;
                inputs.slDaysOff.value = currentUser.SlDaysOff || 0;

                inputs.overtime15x.value = currentUser.Overtime15x || 0;
                inputs.overtime2x.value = currentUser.Overtime2x || 0;
                inputs.overtime3x.value = currentUser.Overtime3x || 0;
                inputs.otDays8.value = currentUser.OtDays8 || 0;
                inputs.otDays12.value = currentUser.OtDays12 || 0;

                inputs.attendanceIncentive.value = formatCurrencyInput(currentUser.AttendanceIncentive !== undefined && currentUser.AttendanceIncentive !== null && currentUser.AttendanceIncentive !== 0 ? currentUser.AttendanceIncentive : 195500);
                inputs.certificateBonus.value = formatCurrencyInput(currentUser.CertificateBonus || 0);
                inputs.performanceBonus.value = formatCurrencyInput(currentUser.PerformanceBonus !== undefined ? currentUser.PerformanceBonus : 900000);

                inputs.insurancePercent.value = currentUser.InsurancePercent || 10.5;
                inputs.taxThreshold.value = formatCurrencyInput(currentUser.TaxThreshold || 15500000);

                // Remember mid-month salary data for currentUser, but DO NOT auto-enable toggle on login
                if (inputs.midMonthSalaryToggle) {
                    inputs.midMonthSalaryToggle.checked = false;
                }
                const midMonthContainer = document.getElementById('midMonthSalaryContainer');
                if (midMonthContainer) {
                    midMonthContainer.classList.add('hidden');
                }

                if (inputs.oldBasicSalary) inputs.oldBasicSalary.value = currentUser.OldBasicSalary ? formatCurrencyInput(currentUser.OldBasicSalary) : formatCurrencyInput(currentUser.BasicSalary || 0);
                if (inputs.newBasicSalary) inputs.newBasicSalary.value = currentUser.NewBasicSalary ? formatCurrencyInput(currentUser.NewBasicSalary) : formatCurrencyInput(currentUser.BasicSalary || 0);
                if (inputs.slDaysOff1) inputs.slDaysOff1.value = currentUser.SlDaysOff1 || 0;
                if (inputs.slDaysOff2) inputs.slDaysOff2.value = currentUser.SlDaysOff2 || 0;
                if (inputs.overtime15x1) inputs.overtime15x1.value = currentUser.Overtime15x1 || 0;
                if (inputs.overtime2x1) inputs.overtime2x1.value = currentUser.Overtime2x1 || 0;
                if (inputs.overtime3x1) inputs.overtime3x1.value = currentUser.Overtime3x1 || 0;
                if (inputs.overtime15x2) inputs.overtime15x2.value = currentUser.Overtime15x2 || 0;
                if (inputs.overtime2x2) inputs.overtime2x2.value = currentUser.Overtime2x2 || 0;
                if (inputs.overtime3x2) inputs.overtime3x2.value = currentUser.Overtime3x2 || 0;

                updateMidMonthLockState();

                resetToDefaultTab();
                switchScreen('main');
                loginError.classList.add('hidden');
            } else if (result.needsRegistration) {
                switchScreen('register');
                document.getElementById('regUsername').value = username;
                document.getElementById('regFullName').value = '';
                document.getElementById('regBasicSalary').value = '';
                document.getElementById('regMealAllowance').value = '';
                document.getElementById('regTravelAllowance').value = '';
                document.getElementById('regHousingAllowance').value = '';
                document.getElementById('regAttendanceIncentive').value = '';
                document.getElementById('regCertificateBonus').value = '';
                document.getElementById('regOtherBonus').value = '';
                document.getElementById('regInsurancePercent').value = '10.5';
                document.getElementById('regTaxThreshold').value = formatCurrencyInput(15500000);
                regError.classList.add('hidden');
                loginError.classList.add('hidden');
            } else {
                showError(result.message || "Đăng nhập thất bại");
            }
        }
    } catch (e) {
        showError("Lỗi kết nối: " + e.message);
    } finally {
        loginBtn.innerHTML = "Đăng Nhập";
        loginBtn.disabled = false;
    }
});

btnCancelReg.addEventListener('click', () => {
    switchScreen('login');
});

btnRegister.addEventListener('click', async () => {
    const username = document.getElementById('regUsername').value;
    const fullName = document.getElementById('regFullName').value.trim();
    const basicSalary = parseNumber(document.getElementById('regBasicSalary').value) || 0;

    if (!fullName || basicSalary <= 0) {
        regError.textContent = "Vui lòng nhập Họ tên và Lương cơ bản hợp lệ!";
        regError.classList.remove('hidden');
        return;
    }

    btnRegister.disabled = true;
    btnRegister.innerHTML = "Đang đăng ký...";

    try {
        const backend = getBackend();
        if (backend) {
            const payload = {
                username: username,
                fullName: fullName,
                basicSalary: basicSalary,
                mealAllowance: parseNumber(document.getElementById('regMealAllowance').value) || 0,
                travelAllowance: parseNumber(document.getElementById('regTravelAllowance').value) || 0,
                housingAllowance: parseNumber(document.getElementById('regHousingAllowance').value) || 0,
                attendanceIncentive: parseNumber(document.getElementById('regAttendanceIncentive').value) || 0,
                certificateBonus: parseNumber(document.getElementById('regCertificateBonus').value) || 0,
                otherBonus: parseNumber(document.getElementById('regOtherBonus').value) || 0,
                insurancePercent: parseNumber(document.getElementById('regInsurancePercent').value) || 0,
                taxThreshold: parseNumber(document.getElementById('regTaxThreshold').value) || 0
            };
            const resultJson = await backend.RegisterUser(JSON.stringify(payload));
            const result = JSON.parse(resultJson);

            if (result.success) {
                usernameInput.value = username;

                // Tự động đồng bộ Nhân viên mới lên Cloud ngay lập tức
                if (typeof window.autoSyncCurrentUserToCloud === 'function') {
                    window.currentUsername = username;
                    window.autoSyncCurrentUserToCloud();
                }

                switchScreen('login');
                btnLogin.click();
            } else {
                regError.textContent = result.message || "Đăng ký thất bại";
                regError.classList.remove('hidden');
            }
        }
    } catch (e) {
        regError.textContent = "Lỗi: " + e.message;
        regError.classList.remove('hidden');
    } finally {
        btnRegister.innerHTML = "Đăng Ký & Đăng Nhập";
        btnRegister.disabled = false;
    }
});

const handleLogout = () => {
    currentUser = null;
    usernameInput.value = '';
    resGross.textContent = '0 VNĐ';
    resTax.textContent = '0 VNĐ';
    resInsurance.textContent = '0 VNĐ';
    resNet.textContent = '0 VNĐ';

    // Reset Mid-month salary toggle and container
    if (inputs.midMonthSalaryToggle) {
        inputs.midMonthSalaryToggle.checked = false;
    }
    const midMonthContainer = document.getElementById('midMonthSalaryContainer');
    if (midMonthContainer) {
        midMonthContainer.classList.add('hidden');
    }

    // Clear mid-month inputs
    if (inputs.oldBasicSalary) inputs.oldBasicSalary.value = '';
    if (inputs.newBasicSalary) inputs.newBasicSalary.value = '';
    if (inputs.slDaysOff1) inputs.slDaysOff1.value = '0';
    if (inputs.slDaysOff2) inputs.slDaysOff2.value = '0';
    if (inputs.overtime15x1) inputs.overtime15x1.value = '0';
    if (inputs.overtime2x1) inputs.overtime2x1.value = '0';
    if (inputs.overtime3x1) inputs.overtime3x1.value = '0';
    if (inputs.overtime15x2) inputs.overtime15x2.value = '0';
    if (inputs.overtime2x2) inputs.overtime2x2.value = '0';
    if (inputs.overtime3x2) inputs.overtime3x2.value = '0';

    updateMidMonthLockState();

    // Reset main screen inputs
    if (inputs.basicSalary) inputs.basicSalary.value = '';
    if (inputs.mealAllowance) inputs.mealAllowance.value = '';
    if (inputs.travelAllowance) inputs.travelAllowance.value = '';
    if (inputs.housingAllowance) inputs.housingAllowance.value = '';
    if (inputs.otherBonus) inputs.otherBonus.value = '';
    if (inputs.alDaysOff) inputs.alDaysOff.value = '0';
    if (inputs.slDaysOff) inputs.slDaysOff.value = '0';
    if (inputs.overtime15x) inputs.overtime15x.value = '0';
    if (inputs.overtime2x) inputs.overtime2x.value = '0';
    if (inputs.overtime3x) inputs.overtime3x.value = '0';
    if (inputs.otDays8) inputs.otDays8.value = '0';
    if (inputs.otDays12) inputs.otDays12.value = '0';
    if (inputs.attendanceIncentive) inputs.attendanceIncentive.value = '';
    if (inputs.certificateBonus) inputs.certificateBonus.value = '';
    if (inputs.performanceBonus) inputs.performanceBonus.value = '';

    resetToDefaultTab();
    switchScreen('login');
};

if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
const btnLogoutProfile = document.getElementById('btnLogoutProfile');
if (btnLogoutProfile) btnLogoutProfile.addEventListener('click', handleLogout);


welcomeText.addEventListener('click', () => {
    if (!currentUser) return;
    document.getElementById('profUsername').value = currentUser.Username || '';
    document.getElementById('profFullName').value = currentUser.FullName || '';
    document.getElementById('profBasicSalary').value = formatCurrencyInput(currentUser.BasicSalary || 0);
    document.getElementById('profMealAllowance').value = formatCurrencyInput(currentUser.MealAllowance || 0);
    document.getElementById('profTravelAllowance').value = formatCurrencyInput(currentUser.TravelAllowance !== undefined && currentUser.TravelAllowance !== null && currentUser.TravelAllowance !== 0 ? currentUser.TravelAllowance : 195500);
    document.getElementById('profHousingAllowance').value = formatCurrencyInput(currentUser.HousingAllowance || 0);
    document.getElementById('profAttendanceIncentive').value = formatCurrencyInput(currentUser.AttendanceIncentive !== undefined && currentUser.AttendanceIncentive !== null && currentUser.AttendanceIncentive !== 0 ? currentUser.AttendanceIncentive : 195500);
    document.getElementById('profCertificateBonus').value = formatCurrencyInput(currentUser.CertificateBonus || 0);
    document.getElementById('profOtherBonus').value = formatCurrencyInput(currentUser.OtherBonus || 0);
    document.getElementById('profInsurancePercent').value = currentUser.InsurancePercent || 10.5;
    document.getElementById('profTaxThreshold').value = formatCurrencyInput(currentUser.TaxThreshold || 15500000);

    profError.classList.add('hidden');
    switchScreen('profile');
});

btnCancelProfile.addEventListener('click', () => {
    switchScreen('main');
});

btnSaveProfile.addEventListener('click', async () => {
    const fullName = document.getElementById('profFullName').value.trim();
    const basicSalary = parseNumber(document.getElementById('profBasicSalary').value) || 0;

    if (!fullName || basicSalary <= 0) {
        profError.textContent = "Vui lòng nhập Họ tên và Lương cơ bản hợp lệ!";
        profError.classList.remove('hidden');
        return;
    }

    btnSaveProfile.disabled = true;
    btnSaveProfile.innerHTML = "Đang lưu...";

    try {
        const backend = getBackend();
        if (backend) {
            const payload = {
                username: currentUser.Username,
                fullName: fullName,
                basicSalary: basicSalary,
                mealAllowance: parseNumber(document.getElementById('profMealAllowance').value) || 0,
                travelAllowance: parseNumber(document.getElementById('profTravelAllowance').value) || 0,
                housingAllowance: parseNumber(document.getElementById('profHousingAllowance').value) || 0,
                attendanceIncentive: parseNumber(document.getElementById('profAttendanceIncentive').value) || 0,
                certificateBonus: parseNumber(document.getElementById('profCertificateBonus').value) || 0,
                otherBonus: parseNumber(document.getElementById('profOtherBonus').value) || 0,
                insurancePercent: parseNumber(document.getElementById('profInsurancePercent').value) || 0,
                taxThreshold: parseNumber(document.getElementById('profTaxThreshold').value) || 0
            };
            const resultJson = await backend.UpdateProfile(JSON.stringify(payload));
            const result = JSON.parse(resultJson);

            if (result.success) {
                // Update current user
                currentUser = result.user;
                updateWelcomeUserDisplay(currentUser.FullName || currentUser.Username);

                // Refresh main inputs
                inputs.basicSalary.value = formatCurrencyInput(currentUser.BasicSalary || 0);
                inputs.mealAllowance.value = formatCurrencyInput(currentUser.MealAllowance || 0);
                inputs.travelAllowance.value = formatCurrencyInput(currentUser.TravelAllowance || 0);
                inputs.housingAllowance.value = formatCurrencyInput(currentUser.HousingAllowance || 0);
                inputs.otherBonus.value = formatCurrencyInput(currentUser.Allowance || 0);
                inputs.attendanceIncentive.value = formatCurrencyInput(currentUser.AttendanceIncentive || 0);
                inputs.certificateBonus.value = formatCurrencyInput(currentUser.CertificateBonus || 0);
                inputs.insurancePercent.value = currentUser.InsurancePercent || 10.5;
                inputs.taxThreshold.value = formatCurrencyInput(currentUser.TaxThreshold || 15500000);

                // Tự động đồng bộ Hồ Sơ mới lên Cloud ngay lập tức
                if (typeof window.autoSyncCurrentUserToCloud === 'function') {
                    window.autoSyncCurrentUserToCloud();
                }

                setTimeout(() => {
                    switchScreen('main');
                }, 100);
            } else {
                profError.textContent = result.message || "Lưu thất bại";
                profError.classList.remove('hidden');
            }
        }
    } catch (e) {
        profError.textContent = "Lỗi: " + e.message;
        profError.classList.remove('hidden');
    } finally {
        setTimeout(() => {
            btnSaveProfile.innerHTML = "Lưu Thay Đổi";
            btnSaveProfile.disabled = false;
        }, 100);
    }
});

calcBtn.addEventListener('click', async () => {
    if (!currentUser) return;

    // Auto-sanitize all inputs: reset any empty or negative values to 0
    Object.values(inputs).forEach(input => {
        if (!input || input.readOnly) return;
        let rawVal = input.value !== undefined && input.value !== null ? input.value.toString().trim() : "";
        let num = parseNumber(input.value);
        if (rawVal === "" || num < 0 || rawVal.includes('-')) {
            if (input.classList.contains('currency-input')) {
                input.value = "0";
            } else if (input.type === 'number') {
                input.value = 0;
            }
        }
    });

    const month = parseInt(inputs.month.value) || 0;
    if (month < 1 || month > 12) {
        alert("Vui lòng nhập tháng hợp lệ (1-12).");
        return;
    }

    calcBtn.innerHTML = "Đang tính...";
    calcBtn.disabled = true;

    const isMidMonthActive = inputs.midMonthSalaryToggle ? inputs.midMonthSalaryToggle.checked : false;
    const calcBasicSalary = isMidMonthActive 
        ? (inputs.newBasicSalary ? parseNumber(inputs.newBasicSalary.value) : 0)
        : (parseNumber(inputs.basicSalary.value) || 0);

    try {
        const payload = {
            username: currentUser.Username,
            month: month,
            year: parseInt(inputs.year.value) || 0,
            workingDays: parseNumber(inputs.workingDays.value) || 0,
            basicSalary: calcBasicSalary,
            mealAllowance: parseNumber(inputs.mealAllowance.value) || 0,
            travelAllowance: parseNumber(inputs.travelAllowance.value) || 0,
            housingAllowance: parseNumber(inputs.housingAllowance.value) || 0,
            allowance: 0,
            otherBonus: parseNumber(inputs.otherBonus.value) || 0,
            alDaysOff: parseNumber(inputs.alDaysOff.value) || 0,
            slDaysOff: parseNumber(inputs.slDaysOff.value) || 0,
            leaveDays: 0,
            overtime15x: parseNumber(inputs.overtime15x.value) || 0,
            overtime2x: parseNumber(inputs.overtime2x.value) || 0,
            overtime3x: parseNumber(inputs.overtime3x.value) || 0,
            otDays8: parseNumber(inputs.otDays8.value) || 0,
            otDays12: parseNumber(inputs.otDays12.value) || 0,
            otMeal8Amount: currentUser && currentUser.OtMeal8Amount ? currentUser.OtMeal8Amount : 20000,
            otMeal12Amount: currentUser && currentUser.OtMeal12Amount ? currentUser.OtMeal12Amount : 30000,
            attendanceIncentive: parseNumber(inputs.attendanceIncentive.value) || 0,
            certificateBonus: parseNumber(inputs.certificateBonus.value) || 0,
            recognizeCount: 0,
            ratingBonus: '',
            insurancePercent: parseNumber(inputs.insurancePercent.value) || 0,
            taxThreshold: parseNumber(inputs.taxThreshold.value) || 0,
            performanceBonus: parseNumber(inputs.performanceBonus.value) || 0,
            perfDeduct1: currentUser.PerfDeduct1 !== undefined ? currentUser.PerfDeduct1 : 500000,
            perfDeduct2: currentUser.PerfDeduct2 !== undefined ? currentUser.PerfDeduct2 : 700000,
            isMidMonthSalaryChange: inputs.midMonthSalaryToggle ? inputs.midMonthSalaryToggle.checked : false,
            oldBasicSalary: inputs.oldBasicSalary ? parseNumber(inputs.oldBasicSalary.value) : 0,
            newBasicSalary: inputs.newBasicSalary ? parseNumber(inputs.newBasicSalary.value) : 0,
            slDaysOff1: inputs.slDaysOff1 ? parseNumber(inputs.slDaysOff1.value) : 0,
            slDaysOff2: inputs.slDaysOff2 ? parseNumber(inputs.slDaysOff2.value) : 0,
            overtime15x1: inputs.overtime15x1 ? parseNumber(inputs.overtime15x1.value) : 0,
            overtime2x1: inputs.overtime2x1 ? parseNumber(inputs.overtime2x1.value) : 0,
            overtime3x1: inputs.overtime3x1 ? parseNumber(inputs.overtime3x1.value) : 0,
            overtime15x2: inputs.overtime15x2 ? parseNumber(inputs.overtime15x2.value) : 0,
            overtime2x2: inputs.overtime2x2 ? parseNumber(inputs.overtime2x2.value) : 0,
            overtime3x2: inputs.overtime3x2 ? parseNumber(inputs.overtime3x2.value) : 0
        };

        const backend = getBackend();
        if (backend) {
            const resultJson = await backend.CalculateSalary(JSON.stringify(payload));
            const result = JSON.parse(resultJson);

            if (result.success) {
                animateValue(resGross, 0, result.gross, 1000);
                animateValue(resInsurance, 0, result.insurance, 1200);
                animateValue(resTax, 0, result.tax, 1200);
                animateValue(resNet, 0, result.net, 1500);

                // Tự động đẩy kết quả vừa tính toán lên Cloud Firestore ngay lập tức
                if (typeof window.autoSyncCurrentUserToCloud === 'function') {
                    window.autoSyncCurrentUserToCloud();
                }
            } else {
                alert(result.message);
            }
        }
    } catch (e) {
        alert("Lỗi tính toán: " + e.message);
    } finally {
        calcBtn.innerHTML = "TÍNH LƯƠNG";
        calcBtn.disabled = false;
    }
});

function showError(msg) {
    loginError.textContent = msg;
    loginError.classList.remove('hidden');
}

function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const currentVal = Math.floor(easeOutQuart * (end - start) + start);

        obj.innerHTML = formatCurrency(currentVal);

        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            obj.innerHTML = formatCurrency(end);
        }
    };
    window.requestAnimationFrame(step);
}

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        loginBtn.click();
    }
});

// Tab Logic
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Custom Gear Config Modal Handler with live thousand separators (commas)
function showGearModal({ title, fields, onSave }) {
    const modal = document.getElementById('gearConfigModal');
    const modalTitle = document.getElementById('gearModalTitle');
    const modalBody = document.getElementById('gearModalBody');
    const btnClose = document.getElementById('btnCloseGearModal');
    const btnCancel = document.getElementById('btnCancelGear');
    const btnSave = document.getElementById('btnSaveGear');

    if (!modal || !modalTitle || !modalBody) return;

    modalTitle.textContent = title || 'Cấu Hình ⚙️';
    modalBody.innerHTML = '';

    fields.forEach(f => {
        const group = document.createElement('div');
        group.className = 'input-group';

        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'numeric';
        input.className = 'currency-input';
        input.id = f.id;
        input.value = formatCurrencyInput(f.value || 0);

        const label = document.createElement('label');
        label.textContent = f.label;

        group.appendChild(input);
        group.appendChild(label);

        if (f.note) {
            const note = document.createElement('p');
            note.className = 'gear-field-note';
            note.textContent = f.note;
            group.appendChild(note);
        }

        modalBody.appendChild(group);
    });

    // Re-initialize currency formatting for newly injected input elements
    initCurrencyInputs();
    initNonNegativeInputs();

    modal.style.display = 'flex';
    modal.scrollTop = 0;

    const closeModal = () => {
        modal.style.display = 'none';
        modal.scrollTop = 0;
        if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
            document.activeElement.blur();
        }
    };

    btnClose.onclick = closeModal;
    btnCancel.onclick = closeModal;
    modal.onclick = (e) => {
        if (e.target === modal) closeModal();
    };

    btnSave.onclick = async () => {
        btnSave.disabled = true;
        btnSave.textContent = 'Đang lưu...';
        try {
            await onSave();
            closeModal();
        } catch (err) {
            alert('Lỗi: ' + err.message);
        } finally {
            btnSave.disabled = false;
            btnSave.textContent = 'Lưu Thay Đổi';
        }
    };
}

// Click gear button to edit Performance Bonus defaults & deductions
function openPerfBonusModal(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!currentUser) return;

    let currentPB = currentUser.PerformanceBonus !== undefined ? currentUser.PerformanceBonus : 900000;
    let currentD1 = currentUser.PerfDeduct1 !== undefined ? currentUser.PerfDeduct1 : 500000;
    let currentD2 = currentUser.PerfDeduct2 !== undefined ? currentUser.PerfDeduct2 : 700000;

    showGearModal({
        title: 'CẤU HÌNH THƯỞNG HIỆU SUẤT & MỨC TRỪ ⚙️',
        fields: [
            { id: 'gearPB', label: 'Mức Thưởng Hiệu Suất mặc định (VNĐ)', value: currentPB },
            { id: 'gearPerfD1', label: 'Tiền trừ khi nghỉ (AL + SL/NP) <= 1 ngày (VNĐ)', value: currentD1 },
            { id: 'gearPerfD2', label: 'Tiền trừ khi nghỉ (AL + SL/NP) 1 đến <= 2 ngày (VNĐ)', value: currentD2, note: 'Ghi chú: Nếu nghỉ > 2 ngày sẽ trừ 100% thưởng.' }
        ],
        onSave: async () => {
            const newPB = parseNumber(document.getElementById('gearPB').value);
            const newD1 = parseNumber(document.getElementById('gearPerfD1').value);
            const newD2 = parseNumber(document.getElementById('gearPerfD2').value);
            const backend = getBackend();
            if (backend) {
                const payload = {
                    username: currentUser.Username,
                    fullName: currentUser.FullName || "",
                    basicSalary: currentUser.BasicSalary || 0,
                    mealAllowance: currentUser.MealAllowance || 0,
                    travelAllowance: currentUser.TravelAllowance || 0,
                    housingAllowance: currentUser.HousingAllowance || 0,
                    attendanceIncentive: currentUser.AttendanceIncentive || 0,
                    certificateBonus: currentUser.CertificateBonus || 0,
                    otherBonus: currentUser.Allowance || 0,
                    insurancePercent: currentUser.InsurancePercent || 0,
                    taxThreshold: currentUser.TaxThreshold || 0,
                    performanceBonus: newPB,
                    perfDeduct1: newD1,
                    perfDeduct2: newD2
                };
                const resultJson = await backend.UpdateProfile(JSON.stringify(payload));
                const result = JSON.parse(resultJson);
                if (result.success) {
                    currentUser = result.user;
                    inputs.performanceBonus.value = formatCurrencyInput(newPB);
                } else {
                    throw new Error(result.message || "Lưu thất bại");
                }
            }
        }
    });
}

const lblPerformanceBonus = document.getElementById('lblPerformanceBonus');
if (lblPerformanceBonus) {
    lblPerformanceBonus.addEventListener('click', openPerfBonusModal);
    lblPerformanceBonus.addEventListener('dblclick', openPerfBonusModal);
}

// Mid-month Salary Modal Handlers
const lblBasicSalary = document.getElementById('lblBasicSalary');
const midMonthSalaryModal = document.getElementById('midMonthSalaryModal');
const btnCloseMidMonthModal = document.getElementById('btnCloseMidMonthModal');
const btnSaveMidMonthModal = document.getElementById('btnSaveMidMonthModal');

function openMidMonthSalaryModal(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (midMonthSalaryModal) {
        midMonthSalaryModal.style.display = 'flex';
        if (inputs.oldBasicSalary && !inputs.oldBasicSalary.value) inputs.oldBasicSalary.value = inputs.basicSalary.value;
        if (inputs.newBasicSalary && !inputs.newBasicSalary.value) inputs.newBasicSalary.value = inputs.basicSalary.value;
        const box = midMonthSalaryModal.querySelector('.mid-month-box');
        if (box) box.scrollTop = 0;
    }
}

function closeMidMonthSalaryModal() {
    if (midMonthSalaryModal) {
        midMonthSalaryModal.style.display = 'none';
    }
    updateMidMonthLockState();
    if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        document.activeElement.blur();
    }
}

if (lblBasicSalary) {
    lblBasicSalary.addEventListener('click', openMidMonthSalaryModal);
    lblBasicSalary.addEventListener('dblclick', openMidMonthSalaryModal);
}
if (btnCloseMidMonthModal) {
    btnCloseMidMonthModal.addEventListener('click', closeMidMonthSalaryModal);
}
if (btnSaveMidMonthModal) {
    btnSaveMidMonthModal.addEventListener('click', closeMidMonthSalaryModal);
}
if (midMonthSalaryModal) {
    midMonthSalaryModal.addEventListener('click', (e) => {
        if (e.target === midMonthSalaryModal) closeMidMonthSalaryModal();
    });
}

// Edit OT 8h/12h Meal Allowance (Ô BÊN TRÁI)
function openOtMeal12Modal(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!currentUser) return;

    let current12 = currentUser.OtMeal12Amount !== undefined && currentUser.OtMeal12Amount > 0 ? currentUser.OtMeal12Amount : 30000;

    showGearModal({
        title: 'CẤU HÌNH TIỀN CƠM OT 8h/12h (Ô BÊN TRÁI) ⚙️',
        fields: [
            { id: 'gearOt12', label: 'Số tiền phụ cấp cơm 1 ngày OT(VNĐ)', value: current12 }
        ],
        onSave: async () => {
            let new12 = parseNumber(document.getElementById('gearOt12').value);
            if (new12 > 0 && new12 < 1000) new12 = new12 * 1000;

            const backend = getBackend();
            if (backend) {
                const current8 = currentUser.OtMeal8Amount !== undefined && currentUser.OtMeal8Amount > 0 ? currentUser.OtMeal8Amount : 20000;
                const payload = {
                    username: currentUser.Username,
                    fullName: currentUser.FullName || "",
                    basicSalary: currentUser.BasicSalary || 0,
                    mealAllowance: currentUser.MealAllowance || 0,
                    travelAllowance: currentUser.TravelAllowance || 0,
                    housingAllowance: currentUser.HousingAllowance || 0,
                    attendanceIncentive: currentUser.AttendanceIncentive || 0,
                    certificateBonus: currentUser.CertificateBonus || 0,
                    otherBonus: currentUser.Allowance || 0,
                    insurancePercent: currentUser.InsurancePercent || 0,
                    taxThreshold: currentUser.TaxThreshold || 0,
                    otMeal12Amount: new12,
                    otMeal8Amount: current8
                };
                const resultJson = await backend.UpdateProfile(JSON.stringify(payload));
                const result = JSON.parse(resultJson);
                if (result.success) {
                    currentUser = result.user;
                } else {
                    throw new Error(result.message || "Lưu thất bại");
                }
            }
        }
    });
}

// Edit OT +4h Meal Allowance (Ô BÊN PHẢI)
function openOtMeal8Modal(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!currentUser) return;

    let current8 = currentUser.OtMeal8Amount !== undefined && currentUser.OtMeal8Amount > 0 ? currentUser.OtMeal8Amount : 20000;

    showGearModal({
        title: 'CẤU HÌNH TIỀN CƠM OT +4h (Ô BÊN PHẢI) ⚙️',
        fields: [
            { id: 'gearOt8', label: 'Số tiền phụ cấp cơm 1 ngày OT(VNĐ)', value: current8 }
        ],
        onSave: async () => {
            let new8 = parseNumber(document.getElementById('gearOt8').value);
            if (new8 > 0 && new8 < 1000) new8 = new8 * 1000;

            const backend = getBackend();
            if (backend) {
                const current12 = currentUser.OtMeal12Amount !== undefined && currentUser.OtMeal12Amount > 0 ? currentUser.OtMeal12Amount : 30000;
                const payload = {
                    username: currentUser.Username,
                    fullName: currentUser.FullName || "",
                    basicSalary: currentUser.BasicSalary || 0,
                    mealAllowance: currentUser.MealAllowance || 0,
                    travelAllowance: currentUser.TravelAllowance || 0,
                    housingAllowance: currentUser.HousingAllowance || 0,
                    attendanceIncentive: currentUser.AttendanceIncentive || 0,
                    certificateBonus: currentUser.CertificateBonus || 0,
                    otherBonus: currentUser.Allowance || 0,
                    insurancePercent: currentUser.InsurancePercent || 0,
                    taxThreshold: currentUser.TaxThreshold || 0,
                    otMeal12Amount: current12,
                    otMeal8Amount: new8
                };
                const resultJson = await backend.UpdateProfile(JSON.stringify(payload));
                const result = JSON.parse(resultJson);
                if (result.success) {
                    currentUser = result.user;
                } else {
                    throw new Error(result.message || "Lưu thất bại");
                }
            }
        }
    });
}

const lblOtDays12 = document.getElementById('lblOtDays12');
const lblOtDays8 = document.getElementById('lblOtDays8');

if (lblOtDays12) {
    lblOtDays12.addEventListener('click', openOtMeal12Modal);
    lblOtDays12.addEventListener('dblclick', openOtMeal12Modal);
}
if (lblOtDays8) {
    lblOtDays8.addEventListener('click', openOtMeal8Modal);
    lblOtDays8.addEventListener('dblclick', openOtMeal8Modal);
}

const allTabBtns = document.querySelectorAll('.tab-btn');
const allTabContents = document.querySelectorAll('.tab-content');

allTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-tab');
        if (!targetId) return;

        // Synchronize all tab buttons (both desktop and mobile bottom bar)
        allTabBtns.forEach(b => {
            if (b.getAttribute('data-tab') === targetId) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });
        allTabContents.forEach(c => c.classList.remove('active'));

        const targetEl = document.getElementById(targetId);
        if (targetEl) targetEl.classList.add('active');

        // Close mobile result sheet if switching away from calc tab
        if (typeof window.toggleResultSheet === 'function') {
            window.toggleResultSheet(false);
        }

        // On mobile: Hide resultsPanel if not on tab-calc
        const resultsPanel = document.getElementById('resultsPanel');
        if (resultsPanel) {
            if (window.innerWidth <= 900) {
                resultsPanel.style.display = (targetId === 'tab-calc') ? '' : 'none';
            } else {
                resultsPanel.style.display = '';
            }
        }

        // Load data if necessary
        if (targetId === 'tab-history') {
            loadHistory();
        } else if (targetId === 'tab-ranking') {
            loadRanking();
        }
    });
});

async function loadHistory() {
    if (!currentUser) return;
    const backend = getBackend();
    if (!backend) return;

    try {
        const resultJson = await backend.GetSalaryHistory(currentUser.Username);
        const result = JSON.parse(resultJson);
        const tbody = document.getElementById('historyTableBody');
        tbody.innerHTML = '';

        if (result.success && result.history.length > 0) {
            // Sort history descending by year and month (latest month on top)
            result.history.sort((a, b) => {
                const parsePeriod = (p) => {
                    if (!p) return 0;
                    const matches = p.match(/(\d{1,2})[\/\-](\d{4})/);
                    if (matches) {
                        const m = parseInt(matches[1], 10);
                        const y = parseInt(matches[2], 10);
                        return y * 100 + m;
                    }
                    return 0;
                };
                return parsePeriod(b.period) - parsePeriod(a.period);
            });

            result.history.forEach(item => {
                const tr = document.createElement('tr');
                tr.style.cursor = 'pointer';
                tr.innerHTML = `
                    <td class="history-cell-click" title="Click để xem chi tiết tính lương">
                        <span style="display: inline-flex; align-items: center; gap: 6px;">
                            ${item.period} 
                            <span style="font-size: 0.8rem; opacity: 0.7; color: var(--primary);">🔍</span>
                        </span>
                    </td>
                    <td class="glow-text-green history-cell-click" title="Click để xem chi tiết tính lương">${formatCurrency(item.netSalary)}</td>
                    <td style="text-align: center;">
                        <button class="btn-3d btn-ghost btn-delete-history" style="padding: 4px 12px; font-size: 0.78rem; color: #ef4444; border-color: rgba(239, 68, 68, 0.3);">Xóa 🗑️</button>
                    </td>
                `;

                // Add row click handler to open detail modal
                tr.querySelectorAll('.history-cell-click').forEach(cell => {
                    cell.addEventListener('click', () => showHistoryDetail(item));
                });

                // Add delete button handler
                const btnDelete = tr.querySelector('.btn-delete-history');
                btnDelete.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm(`Bạn có chắc chắn muốn xóa lịch sử lương kỳ ${item.period}?`)) {
                        deleteHistory(item.period);
                    }
                });

                tbody.appendChild(tr);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align:center">Chưa có dữ liệu lịch sử</td></tr>';
        }
    } catch (e) {
        console.error("Lỗi tải lịch sử: ", e);
    }
}

function showHistoryDetail(item) {
    const modal = document.getElementById('historyDetailModal');
    const title = document.getElementById('modalPeriodTitle');
    const content = document.getElementById('modalDetailContent');
    const btnClose = document.getElementById('btnCloseModal');

    if (!modal || !title || !content) return;

    title.textContent = `Chi Tiết Tính Lương - ${item.period}`;

    if (!item.detail) {
        content.innerHTML = `
            <div style="text-align: center; padding: 20px 10px;">
                <p style="color: var(--text-muted); margin-bottom: 10px;">Dữ liệu tính lương kỳ này chỉ lưu tổng lương thực nhận.</p>
                <div style="font-size: 1.3rem; font-weight: bold;">Tổng Thực Nhận (NET): <span class="glow-text-green">${formatCurrency(item.netSalary)}</span></div>
            </div>
        `;
    } else {
        try {
            const d = typeof item.detail === 'string' ? JSON.parse(item.detail) : item.detail;
            const slDeductionVal = d.slDeduction !== undefined ? d.slDeduction : (d.slDaysOff > 0 ? (d.slDaysOff * ((d.basicSalary + d.mealAllowance) / (d.workingDays || 22))) : 0);

            let bonusMealVal = 0;
            if (d.bonusMeal !== undefined) {
                bonusMealVal = d.bonusMeal;
            } else {
                let m12 = d.otMeal12Amount || 30000;
                let m8 = d.otMeal8Amount || 20000;
                if (d.otDays12 > 0) bonusMealVal += d.otDays12 * m12;
                if (d.otDays8 > 0) bonusMealVal += d.otDays8 * m8;
            }

            const totalSlDays = d.isMidMonthSalaryChange ? ((d.slDaysOff1 || 0) + (d.slDaysOff2 || 0)) : (d.slDaysOff || 0);

            // 1. Tiền Cơm: Khấu trừ do nghỉ SL/NP + Cộng tiền cơm OT -> Hiển thị tổng thực nhận & các badge tương ứng
            const slMealDeductionVal = totalSlDays > 0 ? Math.round(((d.mealAllowance || 0) / (d.workingDays || 22)) * totalSlDays) : 0;
            const actualMealEarned = Math.max(0, (d.mealAllowance || 0) - slMealDeductionVal + bonusMealVal);
            let mealDisplayHtml = formatCurrency(actualMealEarned);

            if (slMealDeductionVal > 0) {
                mealDisplayHtml += `<span style="color: #ef4444; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(239,68,68,0.12); padding: 1px 4px; border-radius: 4px;" title="Trừ tiền cơm do nghỉ SL/NP">-${formatCurrency(slMealDeductionVal)}</span>`;
            }
            if (bonusMealVal > 0) {
                mealDisplayHtml += `<span style="color: #10b981; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(16,185,129,0.12); padding: 1px 4px; border-radius: 4px;" title="Cộng thêm tiền cơm từ ngày OT">+${formatCurrency(bonusMealVal)}</span>`;
            }

            // Calculate OT monetary earnings
            const hourlyRate = (d.basicSalary || 0) / (d.workingDays || 22) / 8;
            const ot15Val = d.overtime15xSalary !== undefined ? d.overtime15xSalary : Math.round((d.overtime15x || 0) * hourlyRate * 1.5);
            const ot20Val = d.overtime2xSalary !== undefined ? d.overtime2xSalary : Math.round((d.overtime2x || 0) * hourlyRate * 2.0);
            const ot30Val = d.overtime3xSalary !== undefined ? d.overtime3xSalary : Math.round((d.overtime3x || 0) * hourlyRate * 3.0);

            let ot15Html = (d.overtime15x || 0) + 'h';
            if (ot15Val > 0) {
                ot15Html += `<span style="color: #10b981; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(16,185,129,0.12); padding: 1px 4px; border-radius: 4px;" title="Thành tiền OT 1.5x">+${formatCurrency(ot15Val)}</span>`;
            }

            let ot20Html = (d.overtime2x || 0) + 'h';
            if (ot20Val > 0) {
                ot20Html += `<span style="color: #10b981; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(16,185,129,0.12); padding: 1px 4px; border-radius: 4px;" title="Thành tiền OT 2.0x">+${formatCurrency(ot20Val)}</span>`;
            }

            let ot30Html = (d.overtime3x || 0) + 'h';
            if (ot30Val > 0) {
                ot30Html += `<span style="color: #10b981; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(16,185,129,0.12); padding: 1px 4px; border-radius: 4px;" title="Thành tiền OT 3.0x">+${formatCurrency(ot30Val)}</span>`;
            }

            const makeItem = (label, value, isHighlight = false, color = 'var(--text-main)') => `
                <div class="history-detail-item">
                    <span class="detail-label">${label}</span>
                    <strong class="detail-value" style="color: ${color}; font-weight: ${isHighlight ? '700' : '600'};">${value}</strong>
                </div>
            `;

            let slDaysHtml = totalSlDays + ' ngày';
            if (slDeductionVal > 0) {
                slDaysHtml += `<span style="color: #ef4444; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(239,68,68,0.12); padding: 1px 4px; border-radius: 4px;" title="Khấu trừ lương SL/NP">-${formatCurrency(slDeductionVal)}</span>`;
            }

            // Calculate Travel Allowance deduction badge
            const baseTravel = d.baseTravelAllowance !== undefined ? d.baseTravelAllowance : d.travelAllowance;
            const travelDeductionVal = d.travelDeduction !== undefined ? d.travelDeduction : (baseTravel > (d.travelAllowance || 0) ? baseTravel - d.travelAllowance : 0);
            let travelDisplayHtml = formatCurrency(d.travelAllowance || 0);
            if (travelDeductionVal > 0) {
                travelDisplayHtml += `<span style="color: #ef4444; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(239,68,68,0.12); padding: 1px 4px; border-radius: 4px;" title="Trừ tiền đi lại do nghỉ phép/nghỉ ốm">-${formatCurrency(travelDeductionVal)}</span>`;
            }

            // Calculate Attendance Incentive deduction badge
            const baseAttendance = d.baseAttendanceIncentive !== undefined ? d.baseAttendanceIncentive : d.attendanceIncentive;
            const attendanceDeductionVal = d.attendanceDeduction !== undefined ? d.attendanceDeduction : (baseAttendance > (d.attendanceIncentive || 0) ? baseAttendance - d.attendanceIncentive : 0);
            let attendanceDisplayHtml = formatCurrency(d.attendanceIncentive || 0);
            if (attendanceDeductionVal > 0) {
                attendanceDisplayHtml += `<span style="color: #ef4444; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(239,68,68,0.12); padding: 1px 4px; border-radius: 4px;" title="Trừ tiền chuyên cần do nghỉ phép/nghỉ ốm">-${formatCurrency(attendanceDeductionVal)}</span>`;
            }

            // Calculate Performance Bonus deduction badge
            const basePerf = d.basePerformanceBonus !== undefined ? d.basePerformanceBonus : d.performanceBonus;
            const perfDeductionVal = d.perfDeduction !== undefined ? d.perfDeduction : (basePerf > (d.performanceBonus || 0) ? basePerf - d.performanceBonus : 0);
            let perfDisplayHtml = formatCurrency(d.performanceBonus || 0);
            if (perfDeductionVal > 0) {
                perfDisplayHtml += `<span style="color: #ef4444; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(239,68,68,0.12); padding: 1px 4px; border-radius: 4px;" title="Trừ thưởng hiệu suất do nghỉ phép/nghỉ ốm">-${formatCurrency(perfDeductionVal)}</span>`;
            }

            const dailyBasicSalary = Math.round((d.basicSalary || 0) / (d.workingDays || 22));

            // 2. Lương Cơ Bản: Badge trừ chỉ tính phần Lương Cơ Bản (không cộng tiền cơm)
            const slBasicDeductionVal = totalSlDays > 0 ? Math.round(((d.basicSalary || 0) / (d.workingDays || 22)) * totalSlDays) : 0;
            let basicSalaryLabelDisplay = formatCurrency(d.basicSalary || 0);
            let dailyBasicSalaryLabelDisplay = formatCurrency(dailyBasicSalary);
            if (slBasicDeductionVal > 0 && !d.isMidMonthSalaryChange) {
                const actualEarnedBasic = Math.max(0, (d.basicSalary || 0) - slBasicDeductionVal);
                basicSalaryLabelDisplay = `${formatCurrency(actualEarnedBasic)} <span style="color: #ef4444; font-size: 0.72rem; font-weight: 700; margin-left: 3px; background: rgba(239,68,68,0.12); padding: 1px 4px; border-radius: 4px;" title="Trừ Lương Cơ Bản do nghỉ SL/NP">-${formatCurrency(slBasicDeductionVal)}</span>`;
            } else if (d.isMidMonthSalaryChange) {
                const d1 = Math.round((d.oldBasicSalary || 0) / (d.workingDays || 22));
                const d2 = Math.round((d.newBasicSalary || 0) / (d.workingDays || 22));
                basicSalaryLabelDisplay = `<span class="val-salary-transition">${formatCurrency(d.oldBasicSalary || 0)} <span class="arrow-sep">➔</span> ${formatCurrency(d.newBasicSalary || 0)}</span>`;
                dailyBasicSalaryLabelDisplay = `<span class="val-salary-transition">${formatCurrency(d1)} <span class="arrow-sep">➔</span> ${formatCurrency(d2)}</span>`;
            }

            let midMonthHtml = '';
            if (d.isMidMonthSalaryChange) {
                const ot1Total = (d.ot15xSalary1 || 0) + (d.ot2xSalary1 || 0) + (d.ot3xSalary1 || 0);
                const ot2Total = (d.ot15xSalary2 || 0) + (d.ot2xSalary2 || 0) + (d.ot3xSalary2 || 0);
                const otHours1 = (d.overtime15x1 || 0) + (d.overtime2x1 || 0) + (d.overtime3x1 || 0);
                const otHours2 = (d.overtime15x2 || 0) + (d.overtime2x2 || 0) + (d.overtime3x2 || 0);
                midMonthHtml = `
                    <div class="history-midmonth-card">
                        <div class="hmm-header">
                            <span class="hmm-title">📈 Điều Chỉnh Tăng Lương Giữa Kỳ</span>
                            <span class="hmm-badge">2 Mức Lương Đan Xen</span>
                        </div>
                        <div class="hmm-stages-grid">
                            <!-- GD 1 -->
                            <div class="hmm-stage-box hmm-stage-gd1">
                                <div class="hmm-stage-head">
                                    <span class="hmm-stage-name">🗓️ GD 1 (21 - 31)</span>
                                    <span class="hmm-stage-salary text-amber">${formatCurrency(d.oldBasicSalary || 0)}</span>
                                </div>
                                <div class="hmm-metrics-list">
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Công chuẩn / Làm:</span>
                                        <span class="hmm-val"><strong>${d.workedDays1 || 0}</strong>/${d.w1 || 0} ngày</span>
                                    </div>
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Lương đi làm:</span>
                                        <span class="hmm-val text-green">+${formatCurrency(d.regularSalary1 || 0)}</span>
                                    </div>
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Trừ SL/NP:</span>
                                        <span class="hmm-val ${d.slDeduction1 > 0 ? 'text-red' : ''}">${d.slDeduction1 > 0 ? '-' + formatCurrency(d.slDeduction1) : '0 đ'} (${d.slDaysOff1 || 0}d)</span>
                                    </div>
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Tăng ca OT:</span>
                                        <span class="hmm-val text-blue">+${formatCurrency(ot1Total)} <small class="hmm-ot-detail">(${otHours1}h)</small></span>
                                    </div>
                                </div>
                            </div>

                            <!-- GD 2 -->
                            <div class="hmm-stage-box hmm-stage-gd2">
                                <div class="hmm-stage-head">
                                    <span class="hmm-stage-name">🗓️ GD 2 (01 - 20)</span>
                                    <span class="hmm-stage-salary text-cyan">${formatCurrency(d.newBasicSalary || 0)}</span>
                                </div>
                                <div class="hmm-metrics-list">
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Công chuẩn / Làm:</span>
                                        <span class="hmm-val"><strong>${d.workedDays2 || 0}</strong>/${d.w2 || 0} ngày</span>
                                    </div>
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Lương đi làm:</span>
                                        <span class="hmm-val text-green">+${formatCurrency(d.regularSalary2 || 0)}</span>
                                    </div>
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Trừ SL/NP:</span>
                                        <span class="hmm-val ${d.slDeduction2 > 0 ? 'text-red' : ''}">${d.slDeduction2 > 0 ? '-' + formatCurrency(d.slDeduction2) : '0 đ'} (${d.slDaysOff2 || 0}d)</span>
                                    </div>
                                    <div class="hmm-metric-row">
                                        <span class="hmm-lbl">Tăng ca OT:</span>
                                        <span class="hmm-val text-blue">+${formatCurrency(ot2Total)} <small class="hmm-ot-detail">(${otHours2}h)</small></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="hmm-footer">
                            <span class="hmm-footer-icon">🛡️</span>
                            <span class="hmm-footer-text">Trích BHXH theo Lương Mới (${formatCurrency(d.newBasicSalary || 0)}): <strong class="text-red">-${formatCurrency(d.insurance || 0)}</strong></span>
                        </div>
                    </div>
                `;
            }

            content.innerHTML = `
                ${midMonthHtml}
                <div class="history-detail-grid">
                    ${makeItem('Lương Cơ Bản', basicSalaryLabelDisplay)}
                    ${makeItem('Ngày công chuẩn', (d.workingDays || 0) + ' ngày')}
                    ${makeItem('Lương CB 1 ngày', dailyBasicSalaryLabelDisplay)}
                    ${makeItem('Tiền Cơm', mealDisplayHtml)}
                    ${makeItem('Tiền đi lại', travelDisplayHtml)}
                    ${makeItem('Tiền nhà ở', formatCurrency(d.housingAllowance || 0))}
                    ${makeItem('Tiền chuyên cần', attendanceDisplayHtml)}
                    ${makeItem('Tiền Cert', formatCurrency(d.certificateBonus || 0))}
                    ${makeItem('Thưởng Hiệu suất', perfDisplayHtml)}
                    ${makeItem('Thưởng & PC khác', formatCurrency(d.otherBonus || 0))}
                    ${makeItem('Nghỉ Phép (AL)', (d.alDaysOff || 0) + ' ngày')}
                    ${makeItem('Nghỉ SL/NP', slDaysHtml)}
                    ${makeItem('Tăng ca 1.5x', ot15Html)}
                    ${makeItem('Tăng ca 2.0x', ot20Html)}
                    ${makeItem('Tăng ca 3.0x', ot30Html)}
                </div>

                <div class="history-detail-summary">
                    <div class="summary-stat-row">
                        <div class="stat-col">
                            <span class="stat-lbl">Gross</span>
                            <strong class="stat-val text-blue">${formatCurrency(d.gross || 0)}</strong>
                        </div>
                        <div class="stat-col">
                            <span class="stat-lbl">BHXH</span>
                            <strong class="stat-val text-red">-${formatCurrency(d.insurance || 0)}</strong>
                        </div>
                        <div class="stat-col">
                            <span class="stat-lbl">Thuế</span>
                            <strong class="stat-val text-red">-${formatCurrency(d.tax || 0)}</strong>
                        </div>
                    </div>
                    <div class="summary-net-row">
                        <span class="net-lbl">Thực Nhận</span>
                        <strong class="net-val glow-text-green">${formatCurrency(d.net || item.netSalary)}</strong>
                    </div>
                </div>
            `;
        } catch (e) {
            content.innerHTML = `<p style="color: var(--text-muted);">Dữ liệu chi tiết kỳ này không thể định dạng.</p><p>Tổng nhận: <strong class="glow-text-green">${formatCurrency(item.netSalary)}</strong></p>`;
        }
    }

    modal.style.display = 'flex';

    btnClose.onclick = () => {
        modal.style.display = 'none';
    };

    const btnCloseTop = document.getElementById('btnCloseModalTop');
    if (btnCloseTop) {
        btnCloseTop.onclick = () => {
            modal.style.display = 'none';
        };
    }

    modal.onclick = (e) => {
        if (e.target === modal) modal.style.display = 'none';
    };
}

async function deleteHistory(period) {
    if (!currentUser) return;
    const backend = getBackend();
    if (!backend) return;

    try {
        const resultJson = await backend.DeleteSalaryHistoryEntry(currentUser.Username, period);
        const result = JSON.parse(resultJson);
        if (result.success) {
            loadHistory();
        } else {
            alert("Lỗi khi xóa: " + (result.message || "Không xác định"));
        }
    } catch (e) {
        console.error("Lỗi xóa lịch sử: ", e);
    }
}

async function loadRanking() {
    if (!currentUser) return;
    const backend = getBackend();
    if (!backend) return;

    try {
        const defaultPeriod = await getDefaultPayrollPeriod();
        const month = parseInt(inputs.month.value) || defaultPeriod.month;
        const year = parseInt(inputs.year.value) || defaultPeriod.year;

        const resultJson = await backend.GetRanking(month, year);
        const result = JSON.parse(resultJson);
        const tbody = document.getElementById('rankingTableBody');
        tbody.innerHTML = '';

        if (result.success && result.ranking.length > 0) {
            result.ranking.forEach(item => {
                const tr = document.createElement('tr');
                let rankBadge = '';
                let rowClass = '';
                
                if (item.rank === 1) {
                    rankBadge = '<span class="rank-badge rank-gold">🥇 1</span>';
                    rowClass = 'rank-row-top1';
                } else if (item.rank === 2) {
                    rankBadge = '<span class="rank-badge rank-silver">🥈 2</span>';
                    rowClass = 'rank-row-top2';
                } else if (item.rank === 3) {
                    rankBadge = '<span class="rank-badge rank-bronze">🥉 3</span>';
                    rowClass = 'rank-row-top3';
                } else {
                    rankBadge = `<span class="rank-badge rank-normal">${item.rank}</span>`;
                }

                if (rowClass) tr.classList.add(rowClass);

                tr.innerHTML = `
                    <td class="rank-col-badge">${rankBadge}</td>
                    <td class="rank-col-name">${item.name}</td>
                    <td class="rank-col-salary glow-text-green">${formatCurrency(item.netSalary)}</td>
                    <td class="rank-col-comment">${item.comment || ''}</td>
                `;
                tbody.appendChild(tr);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center">Chưa có dữ liệu xếp hạng tháng này</td></tr>';
        }
    } catch (e) {
        console.error("Lỗi tải xếp hạng: ", e);
    }
}

function initCompanyLogoModals() {
    const badgeManpower = document.getElementById('badgeManpower') || document.querySelector('.logo-left');
    const badgeIntel = document.getElementById('badgeIntel') || document.querySelector('.logo-right');
    const companyModal = document.getElementById('companyInfoModal');
    const btnCloseCompanyModal = document.getElementById('btnCloseCompanyModal');

    if (badgeManpower && !badgeManpower.hasAttribute('onclick')) {
        badgeManpower.addEventListener('click', () => {
            if (typeof window.openCompanyModal === 'function') {
                window.openCompanyModal('manpower');
            }
        });
    }

    if (badgeIntel && !badgeIntel.hasAttribute('onclick')) {
        badgeIntel.addEventListener('click', () => {
            if (typeof window.openCompanyModal === 'function') {
                window.openCompanyModal('intel');
            }
        });
    }

    if (btnCloseCompanyModal && !btnCloseCompanyModal.hasAttribute('onclick')) {
        btnCloseCompanyModal.addEventListener('click', () => {
            if (typeof window.closeCompanyModal === 'function') {
                window.closeCompanyModal();
            }
        });
    }

    if (companyModal) {
        companyModal.addEventListener('click', (e) => {
            if (e.target === companyModal && typeof window.closeCompanyModal === 'function') {
                window.closeCompanyModal();
            }
        });
    }
}

function initTitleGradientAnimation() {
    const el = document.querySelector('.rainbow-neon-text');
    if (!el) return;

    // Tắt vòng lặp 60fps liên tục trên mobile/cảm ứng để tránh tụt FPS & nóng máy
    const isMobileOrCoarse =
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
        window.innerWidth <= 900 ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (isMobileOrCoarse) {
        el.style.backgroundPosition = '0% 0%';
        return;
    }

    let posX = 0;
    let rafId = null;
    function animate() {
        if (document.hidden) {
            rafId = null;
            return;
        }
        posX = (posX + 0.7) % 300;
        el.style.backgroundPosition = `-${posX}% 0%`;
        rafId = requestAnimationFrame(animate);
    }
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && rafId === null) {
            rafId = requestAnimationFrame(animate);
        }
    });
    rafId = requestAnimationFrame(animate);
}

initCurrencyInputs();
initNonNegativeInputs();
initCompanyLogoModals();
initTitleGradientAnimation();

// =========================================================
// Mobile Accordion & Floating Bottom Result Sheet Handlers
// =========================================================
window.toggleCategoryAccordion = function(groupId) {
    if (window.innerWidth > 900) return; // Keep desktop UI fully expanded & unaffected
    const group = document.getElementById(groupId);
    if (!group) return;

    const isCollapsed = group.classList.toggle('category-collapsed');
    const badge = group.querySelector('.category-accordion-badge');
    if (badge) {
        badge.textContent = isCollapsed ? 'Mở rộng ▼' : 'Thu gọn ▲';
    }
};

window.toggleResultSheet = function(force) {
    if (window.innerWidth > 900) return; // Keep desktop UI unaffected
    const panel = document.getElementById('resultsPanel');
    const overlay = document.getElementById('mobileSheetOverlay');
    const arrow = document.getElementById('sheetToggleArrow');
    if (!panel) return;

    const shouldExpand = force !== undefined ? force : !panel.classList.contains('sheet-expanded');
    if (shouldExpand) {
        panel.classList.add('sheet-expanded');
        if (overlay) overlay.classList.add('active');
        if (arrow) arrow.textContent = 'Thu gọn ▼';
    } else {
        panel.classList.remove('sheet-expanded');
        if (overlay) overlay.classList.remove('active');
        if (arrow) arrow.textContent = 'Chi tiết ▲';
    }
};

// =========================================================
// Mobile Calculation Subtabs Switcher (Chấm công / Lương / Trợ cấp)
// =========================================================
window.switchCalcSubtab = function(groupId) {
    const subtabBtns = document.querySelectorAll('.calc-subtab-btn');
    subtabBtns.forEach(btn => {
        if (btn.getAttribute('data-subtab') === groupId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    const groups = ['catGroup1', 'catGroup2', 'catGroup3'];
    groups.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (id === groupId) {
                el.classList.add('subtab-active');
            } else {
                el.classList.remove('subtab-active');
            }
        }
    });
    if (typeof fitMobileViewport === 'function') fitMobileViewport();
};

// =========================================================
// Auto Viewport Fitting for Mobile: Tự động vừa khít mọi kích thước màn hình
// =========================================================
function fitMobileViewport() {
    if (window.innerWidth > 1400 && !window.Capacitor) return; // Tuyệt đối không can thiệp giao diện PC
    if (document.body.classList.contains('keyboard-open')) return; // Không can thiệp vị trí cuộn khi đang mở bàn phím
    if (midMonthSalaryModal && midMonthSalaryModal.style.display === 'flex') return; // Không can thiệp khi đang mở modal 2 mức lương
    
    // Nếu có bất kỳ modal nào đang mở, không can thiệp cuộn của modal
    const anyModal = document.querySelector('#historyDetailModal, #companyModal, #cloudSyncModal, #gearConfigModal');
    if (anyModal && anyModal.style.display === 'flex') return;

    if (window.scrollY !== 0 || window.scrollX !== 0) {
        try {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        } catch (e) {
            window.scrollTo(0, 0);
        }
    }
    if (document.documentElement && document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0;
    if (document.body && document.body.scrollTop !== 0) document.body.scrollTop = 0;

    const mainScreen = document.getElementById('mainScreen');
    if (!mainScreen || mainScreen.classList.contains('hidden')) return;

    const stacked = document.querySelector('.inputs-panel-stacked');
    if (stacked && !document.body.classList.contains('keyboard-open')) {
        stacked.style.paddingBottom = '0px';
    }
}
window.fitMobileViewport = fitMobileViewport;
window.addEventListener('resize', fitMobileViewport);
window.addEventListener('orientationchange', fitMobileViewport);

// Auto-lock to Landscape on Mobile (Capacitor Android & Mobile Web)
async function lockLandscapeOnMobile() {
    try {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ScreenOrientation) {
            await window.Capacitor.Plugins.ScreenOrientation.lock({ orientation: 'landscape' });
            return;
        }
    } catch (e) {
        // Ignored if in browser or desktop
    }

    try {
        if (window.screen && window.screen.orientation && window.screen.orientation.lock) {
            window.screen.orientation.lock('landscape').catch(() => {});
        }
    } catch (e) {}
}
window.addEventListener('load', lockLandscapeOnMobile);
document.addEventListener('deviceready', lockLandscapeOnMobile, false);

// Smart Keyboard Handler on Mobile: Cuộn êm ái, chống chớp giật & ưu tiên 100% cử chỉ vuốt tay
(function initMobileKeyboardHandler() {
    let focusTimer = null;
    let isUserSwiping = false;
    let swipeTimer = null;

    // Helper: Chỉ nhận các ô nhập liệu văn bản/số thực sự kích hoạt bàn phím ảo
    // (BỎ QUA checkbox, radio, button, select, và ô readonly như ô Công chuẩn khi bật AUTO)
    function isEditableKeyboardInput(el) {
        if (!el) return false;
        const tag = el.tagName;
        if (tag === 'TEXTAREA') return !el.readOnly && !el.disabled;
        if (tag === 'INPUT') {
            if (el.readOnly || el.disabled) return false;
            const nonTextTypes = ['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color', 'hidden', 'image'];
            const type = (el.type || '').toLowerCase();
            if (nonTextTypes.includes(type)) return false;
            return true;
        }
        return false;
    }

    // Helper: Kiểm tra thiết bị cảm ứng / màn hình chạm / mobile app
    function isMobileOrTouch() {
        return Boolean(window.Capacitor) ||
               (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
               ('ontouchstart' in window) ||
               (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
    }

    // Khi người dùng đang chạm/vuốt màn hình: TUYỆT ĐỐI không cho bất kỳ mã JS nào can thiệp cuộn!
    window.addEventListener('touchstart', () => {
        isUserSwiping = true;
        clearTimeout(swipeTimer);
        clearTimeout(focusTimer);
    }, { passive: true });

    window.addEventListener('touchmove', () => {
        isUserSwiping = true;
        clearTimeout(swipeTimer);
        clearTimeout(focusTimer);
    }, { passive: true });

    window.addEventListener('touchend', () => {
        clearTimeout(swipeTimer);
        swipeTimer = setTimeout(() => {
            isUserSwiping = false;
        }, 300);
    }, { passive: true });

    document.addEventListener('focusin', (e) => {
        const el = e.target;
        // 1. Chỉ kích hoạt cho ô có bàn phím ảo thực sự
        if (!isEditableKeyboardInput(el)) return;
        // 2. Chỉ kích hoạt trên di động / thiết bị chạm, không áp dụng cho PC bàn phím cơ
        if (!isMobileOrTouch()) return;
        // 3. Hỗ trợ điện thoại màn hình dài xoay ngang (20:9, 21:9 có chiều rộng 1039px - 1280px)
        if (window.innerWidth > 1400 && !window.Capacitor) return;

        document.body.classList.add('keyboard-open');
        clearTimeout(focusTimer);

        // Nếu người dùng đang vuốt tay cuộn trang, không ngắt quãng cử chỉ của họ
        if (isUserSwiping) return;

        // Xử lý ô nhập trong modal 2 mức lương hoặc modal cấu hình gear
        const modalScrollContainer = el.closest('#midMonthSalaryModal, #gearConfigModal, #companyModal, #cloudSyncModal');
        if (modalScrollContainer) {
            focusTimer = setTimeout(() => {
                if (isUserSwiping) return;
                try {
                    const elRect = el.getBoundingClientRect();
                    // Chỉ cuộn nếu ô thực sự bị khuất mép dưới hoặc trên
                    if (elRect.bottom > (window.innerHeight - 30) || elRect.top < 30) {
                        el.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                    }
                } catch (err) {}
            }, 100);
            return;
        }

        // Ô trong màn hình chính hoặc modal khác
        focusTimer = setTimeout(() => {
            if (isUserSwiping) return;
            try {
                const elRect = el.getBoundingClientRect();
                if (elRect.bottom > (window.innerHeight - 30) || elRect.top < 30) {
                    el.scrollIntoView({ behavior: 'auto', block: 'nearest' });
                }
            } catch (err) {}
        }, 100);
    });

    function exitKeyboardMode() {
        document.body.classList.remove('keyboard-open');
    }

    document.addEventListener('focusout', (e) => {
        clearTimeout(focusTimer);
        focusTimer = setTimeout(() => {
            const active = document.activeElement;
            if (!isEditableKeyboardInput(active)) {
                exitKeyboardMode();
            }
        }, 150);
    });

    window.addEventListener('resize', () => {
        const active = document.activeElement;
        if (!isEditableKeyboardInput(active)) {
            exitKeyboardMode();
        }
    });

    // Chạm vào vùng trống ngoài ô nhập liệu để hạ bàn phím an toàn mà không bấm nhầm nút
    document.addEventListener('pointerdown', (e) => {
        if (!document.body.classList.contains('keyboard-open')) return;

        // Nếu chạm vào nút bấm (như nút Tính Lương, nút đóng, nút gạt, tab...) hoặc ô nhập -> để trình duyệt kích hoạt bình thường
        const isInteractive = e.target.closest('button, input, select, textarea, a, .switch-toggle, .tab-btn');
        if (isInteractive) {
            return;
        }

        // Chạm vào bất kỳ vùng trống nào (kể cả nền card kết quả, tiêu đề, khoảng trắng) -> lập tức hạ bàn phím
        const active = document.activeElement;
        if (isEditableKeyboardInput(active)) {
            active.blur();
        }
    }, { passive: true });
})();
