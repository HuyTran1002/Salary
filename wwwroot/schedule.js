/**
 * LỊCH LÀM VIỆC SỐ 2026 - 2027+ (Digital Shift Schedule)
 * Logic xoay ca: 5 ca Night (n) -> FWD -> Off -> 5 ca Mid (m) -> Off -> 5 ca Day (d) -> FWD -> Off (Tổng 20 ngày)
 * - Đến hết 31/12/2026: 8 kíp (A1, A2, B1, B2, C1, C2, D1, D2) + 5 ô ngoại lệ chuyển giao 29-31/12/2026
 * - Từ 01/01/2027 trở đi: gộp thành 4 kíp (A, B, C, D) theo file Lịch 2027
 */

(function () {
    let isScheduleOpen = false;
    let selectedTeam = localStorage.getItem('user_shift_team') || 'A1';
    let selectedMonth = new Date().getMonth() + 1; // Default current month (1-12)
    let selectedYear = Math.min(2030, Math.max(2026, new Date().getFullYear()));
    let lastRenderedDateString = '';

    // Chu kỳ 20 ngày xoay ca chuẩn:
    // 0..4   : 5 ca Night (n)
    // 5      : FWD (Nghỉ 1/2 chuyển Night -> Mid)
    // 6      : Off (Nghỉ 2/2 chuyển Night -> Mid)
    // 7..11  : 5 ca Mid (m)
    // 12     : Off (Nghỉ 1/1 chuyển Mid -> Day)
    // 13..17 : 5 ca Day (d)
    // 18     : FWD (Nghỉ 1/2 chuyển Day -> Night)
    // 19     : Off (Nghỉ 2/2 chuyển Day -> Night)
    const CYCLE_LENGTH = 20;
    const MS_PER_DAY = 86400000;

    // Anchor Mốc Offset chuẩn xác từ ngày 01/08/2026 cho 8 Kíp (đến hết 31/12/2026)
    const TEAM_OFFSETS_2026 = {
        'A1': 0,   // n n n n n FWD Off
        'A2': 2,   // n n n FWD Off
        'B1': 15,  // d d d FWD Off
        'B2': 17,  // d FWD Off
        'C1': 10,  // m m Off
        'C2': 12,  // Off d d d d d FWD Off
        'D1': 5,   // FWD Off m m m m m Off
        'D2': 7    // m m m m m Off
    };

    const ANCHOR_DATE_2026_UTC = Date.UTC(2026, 7, 1); // 01/08/2026

    // 5 ô ngoại lệ chuyển giao ("Time change impact") ngày 29-31/12/2026 từ file Lịch 2027
    const TRANSITION_OVERRIDES_DEC_2026 = {
        '2026-12-29': { 'C2': 'Off' },
        '2026-12-30': { 'D2': 'Off' },
        '2026-12-31': { 'A2': 'Off', 'B2': 'Off', 'D2': 'd' }
    };

    // Từ 01/01/2027 trở đi: gộp 8 kíp -> 4 kíp (A, B, C, D)
    const TEAM_OFFSETS_2027 = {
        'A': 13,   // 01/01/2027: d (5d -> FWD -> Off -> 5n -> FWD -> Off -> 5m -> Off)
        'B': 8,    // 01/01/2027: m (4m -> Off -> 5d -> ...)
        'C': 3,    // 01/01/2027: n (2n -> FWD -> Off -> 5m -> ...)
        'D': 18    // 01/01/2027: FWD (FWD -> Off -> 5n -> ...)
    };

    const ANCHOR_DATE_2027_UTC = Date.UTC(2027, 0, 1); // 01/01/2027

    function normalizeTeamFor2027(team) {
        if (!team) return team;
        if (team === 'N' || team === 'ALL') return team;
        const first = team.charAt(0).toUpperCase();
        if (first === 'A' || first === 'B' || first === 'C' || first === 'D') return first;
        return team;
    }

    function normalizeTeamFor2026(team) {
        if (!team) return team;
        if (team === 'A' || team === 'B' || team === 'C' || team === 'D') return team + '1';
        return team;
    }

    function getShiftFromOffset(offset) {
        if (offset >= 0 && offset <= 4) return 'n';       // 5 Night
        if (offset === 5) return 'FWD';                   // FWD (Nghỉ 1/2 Night -> Mid)
        if (offset === 6) return 'Off';                   // Off (Nghỉ 2/2 Night -> Mid)
        if (offset >= 7 && offset <= 11) return 'm';      // 5 Mid
        if (offset === 12) return 'Off';                  // Off (Nghỉ 1 Mid -> Day)
        if (offset >= 13 && offset <= 17) return 'd';     // 5 Day
        if (offset === 18) return 'FWD';                  // FWD (Nghỉ 1/2 Day -> Night)
        return 'Off';                                     // Off (Nghỉ 2/2 Day -> Night)
    }

    function getShiftForDate(team, targetDate) {
        if (team === 'N') {
            const day = targetDate.getDay();
            if (day >= 1 && day <= 5) return 'd'; // Mon-Fri
            if (day === 6) return 'FWD'; // Sat
            return 'Off'; // Sun
        }

        const y = targetDate.getFullYear();
        const m = targetDate.getMonth();
        const d = targetDate.getDate();
        const targetUtc = Date.UTC(y, m, d);

        // Từ 01/01/2027 trở đi: dùng lịch 4 kíp A, B, C, D
        if (targetUtc >= ANCHOR_DATE_2027_UTC) {
            const groupTeam = normalizeTeamFor2027(team);
            if (!Object.prototype.hasOwnProperty.call(TEAM_OFFSETS_2027, groupTeam)) return 'Off';

            const diffDays = Math.round((targetUtc - ANCHOR_DATE_2027_UTC) / MS_PER_DAY);
            let offset = (TEAM_OFFSETS_2027[groupTeam] + diffDays) % CYCLE_LENGTH;
            if (offset < 0) offset += CYCLE_LENGTH;
            return getShiftFromOffset(offset);
        }

        // Trước 01/01/2027: dùng lịch 8 kíp A1..D2 + kiểm tra ngoại lệ cuối tháng 12/2026
        const team2026 = normalizeTeamFor2026(team);
        const dateKey = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const dayOverride = TRANSITION_OVERRIDES_DEC_2026[dateKey];
        if (dayOverride && Object.prototype.hasOwnProperty.call(dayOverride, team2026)) {
            return dayOverride[team2026];
        }

        if (!Object.prototype.hasOwnProperty.call(TEAM_OFFSETS_2026, team2026)) return 'Off';

        const diffDays = Math.round((targetUtc - ANCHOR_DATE_2026_UTC) / MS_PER_DAY);
        let offset = (TEAM_OFFSETS_2026[team2026] + diffDays) % CYCLE_LENGTH;
        if (offset < 0) offset += CYCLE_LENGTH;
        return getShiftFromOffset(offset);
    }

    function syncTeamSelectorForYear(year) {
        const selTeam = document.getElementById('selShiftTeam');
        if (!selTeam) return;

        const is2027Plus = year >= 2027;
        const desiredMode = is2027Plus ? '4' : '8';
        if (selTeam.dataset.teamMode === desiredMode) return;

        let currentVal = selTeam.value || selectedTeam;
        const options = is2027Plus
            ? [
                { value: 'N', text: 'Shift N (Hành chính)' },
                { value: 'A', text: 'Shift A (A1/A2)' },
                { value: 'B', text: 'Shift B (B1/B2)' },
                { value: 'C', text: 'Shift C (C1/C2)' },
                { value: 'D', text: 'Shift D (D1/D2)' },
                { value: 'ALL', text: '-- Tất cả 4 Shift --' }
            ]
            : [
                { value: 'N', text: 'Shift N (Hành chính)' },
                { value: 'A1', text: 'Shift A1' },
                { value: 'A2', text: 'Shift A2' },
                { value: 'B1', text: 'Shift B1' },
                { value: 'B2', text: 'Shift B2' },
                { value: 'C1', text: 'Shift C1' },
                { value: 'C2', text: 'Shift C2' },
                { value: 'D1', text: 'Shift D1' },
                { value: 'D2', text: 'Shift D2' },
                { value: 'ALL', text: '-- Tất cả 8 Shift --' }
            ];

        selTeam.innerHTML = options.map(o => `<option value="${o.value}">${o.text}</option>`).join('');
        selTeam.dataset.teamMode = desiredMode;

        const mappedVal = is2027Plus ? normalizeTeamFor2027(currentVal) : normalizeTeamFor2026(currentVal);
        const valid = options.some(o => o.value === mappedVal);
        selectedTeam = valid ? mappedVal : (is2027Plus ? 'A' : 'A1');
        selTeam.value = selectedTeam;
    }

    function getShiftLabelAndClass(code) {
        switch (code) {
            case 'n':
                return { label: 'Night (Đêm)', badge: 'n', cssClass: 'night', time: '22:30 - 06:30' };
            case 'm':
                return { label: 'Mid (Chiều)', badge: 'm', cssClass: 'mid', time: '14:30 - 22:30' };
            case 'd':
                return { label: 'Day (Sáng)', badge: 'd', cssClass: 'day', time: '06:30 - 14:30' };
            case 'FWD':
                return { label: 'FWD (Linh hoạt)', badge: 'FWD', cssClass: 'fwd', time: 'Làm việc linh hoạt' };
            default:
                return { label: 'OFF (Nghỉ)', badge: 'Off', cssClass: 'off', time: 'Nghỉ ngơi' };
        }
    }

    // Render bảng lịch dạng Ma Trận Ngang (Landscape Layout y hệt Thẻ in)
    function renderScheduleTable() {
        const thead = document.querySelector('.schedule-table thead');
        const tbody = document.getElementById('scheduleTableBody');
        const summaryText = document.getElementById('shiftSummaryText');
        const selTeam = document.getElementById('selShiftTeam');
        const selMonth = document.getElementById('selShiftMonth');
        const selYear = document.getElementById('selShiftYear');

        if (!tbody) return;

        if (selMonth) selectedMonth = parseInt(selMonth.value, 10);
        if (selYear) selectedYear = parseInt(selYear.value, 10);
        syncTeamSelectorForYear(selectedYear);
        if (selTeam) selectedTeam = selTeam.value;

        // Cập nhật tiêu đề theo Năm được chọn
        const titleEl = document.getElementById('schedulePanelTitle');
        if (titleEl) {
            titleEl.textContent = `📅 LỊCH LÀM VIỆC SỐ ${selectedYear}`;
        }

        localStorage.setItem('user_shift_team', selectedTeam);

        const today = new Date();
        lastRenderedDateString = today.toDateString();
        const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
        const daysOfWeek = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

        // 1. Render Header Rows (Hàng Ngày & Hàng Thứ)
        if (thead) {
            let rowDaysHtml = `<tr><th class="sticky-col">Ngày</th>`;
            let rowLunarDaysHtml = `<tr><th class="sticky-col sticky-lunar-title">Âm Lịch</th>`;
            let rowDaysOfWeekHtml = `<tr><th class="sticky-col">Thứ</th>`;

            for (let d = 1; d <= daysInMonth; d++) {
                const dateObj = new Date(selectedYear, selectedMonth - 1, d);
                const dayOfWeekStr = daysOfWeek[dateObj.getDay()];
                const isToday = (today.getFullYear() === selectedYear && (today.getMonth() + 1) === selectedMonth && today.getDate() === d);
                const todayClass = isToday ? 'today-col' : '';

                rowDaysOfWeekHtml += `<th class="${todayClass}" style="color: ${dateObj.getDay() === 0 ? '#f38ba8' : '#a6adc8'};">${dayOfWeekStr}</th>`;

                // Calculate Lunar Date & Holidays
                let lunarDayStr = "";
                let solarHolidayTitle = "";
                let lunarHolidayTitle = "";
                try {
                    if (typeof window.Lunar !== 'undefined') {
                        const lunar = window.Lunar.fromDate(dateObj);
                        const lD = lunar.getDay();
                        const lM = lunar.getMonth();
                        lunarDayStr = lD === 1 ? `${lD}/${lM}` : `${lD}`;

                        const sD = dateObj.getDate();
                        const sM = dateObj.getMonth() + 1;
                        let solarHols = [];
                        let lunarHols = [];

                        // Solar Holidays
                        const solarKey = `${sD}/${sM}`;
                        const SOLAR_HOLIDAYS = {
                            "1/1": "Tết DL", "9/1": "Ngày HSSV VN", "14/2": "Valentine", "27/2": "Ngày Thầy thuốc VN",
                            "8/3": "Quốc tế Phụ nữ", "20/3": "Quốc tế Hạnh phúc", "26/3": "Thành lập Đoàn", "1/4": "Cá tháng Tư",
                            "30/4": "Giải Phóng MN", "1/5": "Quốc Tế LĐ", "7/5": "Chiến thắng ĐBP", "15/5": "Thành lập Đội",
                            "19/5": "Sinh nhật Bác", "1/6": "Quốc tế Thiếu nhi", "21/6": "Ngày Báo chí VN", "28/6": "Ngày Gia đình VN",
                            "27/7": "Thương binh Liệt sĩ", "19/8": "Cách mạng T8", "2/9": "Quốc Khánh", "1/10": "Người cao tuổi",
                            "10/10": "Giải phóng Thủ đô", "20/10": "Phụ nữ VN", "31/10": "Halloween", "9/11": "Pháp luật VN",
                            "20/11": "Nhà giáo VN", "23/11": "Khởi nghĩa Nam Kỳ", "24/11": "Ngày VH VN", "22/12": "Thành lập QĐND",
                            "24/12": "Giáng sinh (Eve)", "25/12": "Giáng sinh"
                        };

                        if (SOLAR_HOLIDAYS[solarKey]) solarHols.push(SOLAR_HOLIDAYS[solarKey]);
                        if (sD === 1 && sM === 9) solarHols.push("Quốc Khánh"); // Additional day for National Day

                        // Lunar Holidays
                        const lunarKey = `${lD}/${lM}`;
                        const LUNAR_HOLIDAYS = {
                            "15/1": "Tết Nguyên Tiêu", "3/3": "Tết Hàn Thực", "10/3": "Giỗ Tổ HV", "15/4": "Lễ Phật Đản",
                            "5/5": "Tết Đoan Ngọ", "15/7": "Lễ Vu Lan", "15/8": "Tết Trung Thu", "9/9": "Tết Trùng Cửu",
                            "10/10": "Tết Trùng Thập", "15/10": "Tết Hạ Nguyên", "23/12": "Ông Công Ông Táo"
                        };

                        if (LUNAR_HOLIDAYS[lunarKey]) lunarHols.push(LUNAR_HOLIDAYS[lunarKey]);
                        if ((lM === 12 && lD >= 29) || (lM === 1 && lD >= 1 && lD <= 5)) {
                            // Deduplicate if we already added Tet ND
                            if (!lunarHols.includes("Tết NĐ")) lunarHols.push("Tết NĐ");
                        }

                        const HOLIDAY_HISTORY = {
                            "Tết DL": "🎉 Tết Dương lịch (01/01)\nNgày đầu tiên của năm mới theo lịch Gregorius. Đánh dấu sự chuyển giao năm cũ và năm mới trên toàn thế giới.",
                            "Ngày HSSV VN": "🎓 Ngày Học sinh - Sinh viên Việt Nam (09/01)\nKỷ niệm ngày truyền thống của phong trào học sinh, sinh viên và Hội Sinh viên Việt Nam.",
                            "Valentine": "❤️ Lễ Tình nhân (14/02)\nNgày tôn vinh tình yêu đôi lứa trên toàn thế giới, gắn liền với truyền thuyết về vị Thánh tình yêu Valentine.",
                            "Ngày Thầy thuốc VN": "⚕️ Ngày Thầy thuốc Việt Nam (27/02)\nNgày tôn vinh y bác sĩ, gắn liền với bức thư Bác Hồ gửi cán bộ y tế năm 1955: 'Lương y phải như từ mẫu'.",
                            "Quốc tế Phụ nữ": "🌹 Quốc tế Phụ nữ (08/03)\nNgày tôn vinh vẻ đẹp, sự hy sinh của phụ nữ toàn cầu. Ở VN còn là ngày kỷ niệm Khởi nghĩa Hai Bà Trưng hào hùng.",
                            "Quốc tế Hạnh phúc": "😊 Quốc tế Hạnh phúc (20/03)\nNgày lễ của Liên Hợp Quốc truyền tải thông điệp về sự cân bằng, hài hòa và lan tỏa niềm vui trong cuộc sống.",
                            "Thành lập Đoàn": "🚩 Thành lập Đoàn TNCS Hồ Chí Minh (26/03)\nKỷ niệm ngày thành lập lực lượng nòng cốt, tiên phong của thanh niên Việt Nam (1931).",
                            "Cá tháng Tư": "🤡 Cá tháng Tư (01/04)\nNgày hội vui vẻ của những lời nói dối vô hại, mang lại tiếng cười và sự bất ngờ thú vị.",
                            "Giải Phóng MN": "🇻🇳 Giải phóng miền Nam (30/04)\nNgày 30/04/1975, cờ Mặt trận tung bay trên Dinh Độc Lập, đánh dấu sự kiện thống nhất đất nước trọn vẹn.",
                            "Quốc Tế LĐ": "👷 Quốc tế Lao động (01/05)\nBắt nguồn từ cuộc bãi công tại Chicago (Mỹ) năm 1886 đòi quyền làm việc 8 giờ/ngày. Tôn vinh người lao động.",
                            "Chiến thắng ĐBP": "🎖️ Chiến thắng Điện Biên Phủ (07/05)\nKỷ niệm chiến thắng lịch sử năm 1954 'lừng lẫy năm châu, chấn động địa cầu', đập tan ách thực dân Pháp.",
                            "Thành lập Đội": "🧣 Thành lập Đội TNTP Hồ Chí Minh (15/05)\nNgày truyền thống của Đội Thiếu niên Tiền phong, ươm mầm thế hệ tương lai.",
                            "Sinh nhật Bác": "🌻 Sinh nhật Bác (19/05)\nKỷ niệm ngày sinh vị cha già dân tộc, danh nhân văn hóa thế giới Hồ Chí Minh (1890 - 1969).",
                            "Quốc tế Thiếu nhi": "🧸 Quốc tế Thiếu nhi (01/06)\nNgày tết dành riêng cho trẻ em, nhắc nhở toàn nhân loại về quyền và sự bảo vệ trẻ em.",
                            "Ngày Báo chí VN": "📰 Ngày Báo chí Cách mạng VN (21/06)\nKỷ niệm ngày Bác Hồ sáng lập ra tờ báo Thanh Niên (1925), tiếng nói của cách mạng.",
                            "Ngày Gia đình VN": "👨‍👩‍👧‍👦 Ngày Gia đình Việt Nam (28/06)\nNgày tôn vinh, gìn giữ và phát huy những giá trị văn hóa truyền thống tốt đẹp của gia đình Việt.",
                            "Thương binh Liệt sĩ": "🕯️ Thương binh Liệt sĩ (27/07)\nNgày đền ơn đáp nghĩa, tri ấn sâu sắc những anh hùng, thương bệnh binh đã đổ máu vì độc lập tự do.",
                            "Cách mạng T8": "⭐ Cách mạng tháng Tám (19/08)\nKỷ niệm thành công của Cách mạng tháng Tám (1945) và Ngày truyền thống lực lượng Công an Nhân dân.",
                            "Quốc Khánh": "🇻🇳 Quốc khánh (02/09)\nNgày 02/09/1945 tại Quảng trường Ba Đình, Bác Hồ đọc Tuyên ngôn Độc lập khai sinh nước Việt Nam Dân chủ Cộng hòa.",
                            "Người cao tuổi": "👵 Quốc tế Người cao tuổi (01/10)\nNgày tôn vinh những đóng góp và nâng cao nhận thức bảo vệ, chăm sóc người cao tuổi.",
                            "Giải phóng Thủ đô": "🕊️ Giải phóng Thủ đô (10/10)\nKỷ niệm ngày đoàn quân chiến thắng tiến về tiếp quản Thủ đô Hà Nội rợp bóng cờ hoa (1954).",
                            "Phụ nữ VN": "🌸 Ngày Phụ nữ Việt Nam (20/10)\nKỷ niệm thành lập Hội Liên hiệp Phụ nữ Việt Nam, tôn vinh người phụ nữ đảm đang, bất khuất.",
                            "Halloween": "🎃 Lễ hội Halloween (31/10)\nLễ hội hóa trang truyền thống mang ý nghĩa xua đuổi tà ma và vui chơi vào đêm trước Lễ Các Thánh.",
                            "Pháp luật VN": "⚖️ Ngày Pháp luật Việt Nam (09/11)\nNgày tôn vinh Hiến pháp, pháp luật và giáo dục ý thức thượng tôn pháp luật cho toàn dân.",
                            "Nhà giáo VN": "📚 Ngày Nhà giáo Việt Nam (20/11)\nNgày truyền thống 'tôn sư trọng đạo', tri ân sâu sắc các thầy cô giáo trong sự nghiệp trồng người cao cả.",
                            "Khởi nghĩa Nam Kỳ": "🔥 Khởi nghĩa Nam Kỳ (23/11)\nKỷ niệm cuộc khởi nghĩa oanh liệt năm 1940, rung chuyển chính quyền thực dân tại Nam Kỳ.",
                            "Ngày VH VN": "🏛️ Ngày Di sản Văn hóa VN (24/11)\nKỷ niệm Hội nghị Văn hóa toàn quốc 1946: 'Văn hóa soi đường cho quốc dân đi'. Tôn vinh di sản dân tộc.",
                            "Thành lập QĐND": "⚔️ Ngày thành lập Quân đội Nhân dân (22/12)\nKỷ niệm thành lập lực lượng vũ trang nhân dân (1944), đội quân 'từ nhân dân mà ra, vì nhân dân mà chiến đấu'.",
                            "Giáng sinh (Eve)": "🎄 Đêm Giáng Sinh (24/12)\nĐêm Thánh vô cùng, thời khắc thiêng liêng chuẩn bị đón mừng Chúa Giê-su giáng sinh.",
                            "Giáng sinh": "⛪ Lễ Giáng Sinh (25/12)\nLễ kỷ niệm Chúa Giê-su ra đời của tín đồ Công giáo, ngày nay đã trở thành một lễ hội văn hóa toàn cầu.",
                            "Tết Nguyên Tiêu": "🏮 Tết Nguyên Tiêu (Rằm tháng Giêng)\nĐêm trăng tròn đầu tiên của năm, người dân thường lên chùa cầu an, thả hoa đăng và ngắm trăng sáng.",
                            "Tết Hàn Thực": "🍡 Tết Hàn Thực (03/03 ÂL)\nTết ăn đồ nguội lạnh. Ở VN, mọi người làm bánh trôi, bánh chay dâng lên cúng tổ tiên với lòng thành kính.",
                            "Giỗ Tổ HV": "🐉 Giỗ Tổ Hùng Vương (10/03 ÂL)\n'Dù ai đi ngược về xuôi/ Nhớ ngày giỗ Tổ mùng Mười tháng Ba'. Lễ hội tín ngưỡng thờ cúng quốc tổ thiêng liêng.",
                            "Lễ Phật Đản": "🪷 Lễ Phật Đản (Vesak - 15/04 ÂL)\nKỷ niệm ngày Đức Phật Thích Ca Mâu Ni đản sinh. Một trong những ngày lễ thiêng liêng, lớn nhất của Phật giáo.",
                            "Tết Đoan Ngọ": "🌿 Tết Đoan Ngọ (05/05 ÂL)\n'Tết diệt sâu bọ', vào giữa trưa (giờ Ngọ), người dân ăn trái cây, cơm rượu nếp để tiêu trừ bệnh tật trong năm.",
                            "Lễ Vu Lan": "🙏🏻 Lễ Vu Lan báo hiếu (15/07 ÂL)\nNgày lễ lớn của Đạo Phật để con cái báo hiếu công ơn sinh thành của cha mẹ. Đồng thời là ngày Xá tội vong nhân.",
                            "Tết Trung Thu": "🥮 Tết Trung Thu (15/08 ÂL)\nTết của thiếu nhi với đèn ông sao, múa lân. Đồng thời là Tết Đoàn viên để gia đình quây quần thưởng trăng, ăn bánh.",
                            "Tết Trùng Cửu": "🌼 Tết Trùng Cửu (09/09 ÂL)\nNgày Tết cổ truyền mang ý nghĩa trường thọ. Thời xưa thường có tục leo núi cao, ngắm hoa cúc nở rộ.",
                            "Tết Trùng Thập": "🌾 Tết Thường Tân (10/10 ÂL)\nTết Cơm mới, lễ tạ ơn thần linh, đất trời đã ban cho một vụ mùa màng bội thu, no ấm.",
                            "Tết Hạ Nguyên": "🌕 Tết Hạ Nguyên (15/10 ÂL)\nRằm tháng Mười, lễ tạ ân thần linh, tổ tiên vào kỳ rằm cuối cùng của năm trước khi đón năm mới.",
                            "Ông Công Ông Táo": "🐟 Tiễn Ông Công Ông Táo (23/12 ÂL)\nNgày Táo Quân cưỡi cá chép bay về trời báo cáo Ngọc Hoàng về những việc làm, sinh hoạt của gia đình trong năm.",
                            "Tết NĐ": "🧨 Tết Nguyên Đán\nTết cổ truyền thiêng liêng và lớn nhất của Việt Nam. Là dịp gia đình sum vầy, tưởng nhớ tổ tiên, hy vọng năm mới an khang."
                        };

                        if (solarHols.length > 0) {
                            solarHolidayTitle = solarHols.map(h => HOLIDAY_HISTORY[h]).join('&#10;&#10;-------------------------&#10;&#10;');
                        }
                        if (lunarHols.length > 0) {
                            lunarHolidayTitle = lunarHols.map(h => HOLIDAY_HISTORY[h]).join('&#10;&#10;-------------------------&#10;&#10;');
                        }
                    }
                } catch (e) { }

                let solarTitleAttr = solarHolidayTitle ? `title="${solarHolidayTitle}"` : "";
                let solarStyle = solarHolidayTitle ? `color: #f9e2af; font-weight: bold; cursor: help;` : ``;
                let solarStar = solarHolidayTitle ? `<span class="star-badge">★</span>` : '';
                rowDaysHtml += `<th class="${todayClass}" style="${solarStyle}" ${solarTitleAttr}>${d < 10 ? '0' + d : d}${solarStar}</th>`;

                let lunarTitleAttr = lunarHolidayTitle ? `title="${lunarHolidayTitle}"` : "";
                let lunarStyle = lunarHolidayTitle ? `color: #f9e2af; font-weight: bold; cursor: help;` : `color: #f38ba8; font-weight: normal;`;
                let lunarStar = lunarHolidayTitle ? `<span class="star-badge">★</span>` : '';
                rowLunarDaysHtml += `<th class="${todayClass}" style="${lunarStyle}" ${lunarTitleAttr}>${lunarDayStr}${lunarStar}</th>`;
            }

            rowDaysHtml += `</tr>`;
            rowLunarDaysHtml += `</tr>`;
            rowDaysOfWeekHtml += `</tr>`;
            thead.innerHTML = rowDaysHtml + rowLunarDaysHtml + rowDaysOfWeekHtml;
        }

        // 2. Render Rows cho từng Kíp (N, A..D từ 2027 hoặc N, A1..D2 đến hết 2026)
        tbody.innerHTML = '';
        const teamsToRender = selectedTeam === 'ALL'
            ? (selectedYear >= 2027
                ? ['N', 'A', 'B', 'C', 'D']
                : ['N', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'])
            : [selectedTeam];

        let todayShiftInfo = null;

        teamsToRender.forEach(team => {
            const tr = document.createElement('tr');
            let rowHtml = `<td class="sticky-col" style="color: #a6e3a1;">${team}</td>`;

            for (let d = 1; d <= daysInMonth; d++) {
                const dateObj = new Date(selectedYear, selectedMonth - 1, d);
                const isToday = (today.getFullYear() === selectedYear && (today.getMonth() + 1) === selectedMonth && today.getDate() === d);
                const todayClass = isToday ? 'today-col' : '';

                const shiftCode = getShiftForDate(team, dateObj);
                const info = getShiftLabelAndClass(shiftCode);

                if (isToday && (selectedTeam === 'ALL' || selectedTeam === team)) {
                    todayShiftInfo = info;
                }

                rowHtml += `<td class="${todayClass}"><span class="shift-badge ${info.cssClass}">${info.badge}</span></td>`;
            }

            tr.innerHTML = rowHtml;
            tbody.appendChild(tr);
        });

        // 3. Cập nhật thẻ tóm tắt Ca làm việc hiện tại
        updateCurrentShiftSummary();
    }

    // Helper lấy ca làm việc thực tế theo giờ mở app
    function getCurrentTimeShiftInfo() {
        const now = new Date();
        const h = now.getHours();
        const m = now.getMinutes();
        const timeInMins = h * 60 + m;

        // 06:30 (390m) -> 14:30 (870m): Ca Sáng (d)
        // 14:30 (870m) -> 22:30 (1350m): Ca Chiều (m)
        // 22:30 (1350m) -> 06:30 (390m ngày hôm sau): Ca Đêm (n)
        let code = 'n';
        if (timeInMins >= 390 && timeInMins < 870) {
            code = 'd';
        } else if (timeInMins >= 870 && timeInMins < 1350) {
            code = 'm';
        } else {
            code = 'n';
        }

        const timeStr = `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}`;
        return { code, timeStr };
    }

    function updateCurrentShiftSummary() {
        const summaryText = document.getElementById('shiftSummaryText');
        const teamSelect = document.getElementById('selShiftTeam');
        const selectedTeam = teamSelect ? teamSelect.value : 'ALL';

        if (summaryText) {
            const currentTodayDate = new Date();
            const timeShift = getCurrentTimeShiftInfo();
            const currentShiftInfo = getShiftLabelAndClass(timeShift.code);

            if (selectedTeam === 'ALL') {
                const isToday2027Plus = currentTodayDate.getFullYear() >= 2027;
                const allTeams = isToday2027Plus
                    ? ['N', 'A', 'B', 'C', 'D']
                    : ['N', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'];
                const workingTeams = allTeams.filter(t => getShiftForDate(t, currentTodayDate) === timeShift.code);

                summaryText.innerHTML = `${currentShiftInfo.label} (${currentShiftInfo.time}) — <strong>Đang trực:</strong> ${workingTeams.length > 0 ? workingTeams.map(t => 'Shift ' + t).join(', ') : 'Không có'}`;
            } else {
                const displayTeam = currentTodayDate.getFullYear() >= 2027
                    ? normalizeTeamFor2027(selectedTeam)
                    : normalizeTeamFor2026(selectedTeam);
                const shiftCode = getShiftForDate(displayTeam, currentTodayDate);
                const activeInfo = getShiftLabelAndClass(shiftCode);
                summaryText.innerHTML = `Shift <strong>${displayTeam}</strong> hôm nay (${currentTodayDate.getDate()}/${currentTodayDate.getMonth() + 1}): ${activeInfo.label} (${activeInfo.time})`;
            }
        }

        // Cập nhật nhãn Tuần (WW) theo chuẩn Intel (Chủ nhật là .0, tuần bắt đầu từ Chủ nhật)
        const wwBadge = document.getElementById('currentWwBadge');
        if (wwBadge) {
            const dObj = new Date();
            const day = dObj.getDay(); // 0 (CN) -> 6 (T7)

            const sunday = new Date(dObj.getFullYear(), dObj.getMonth(), dObj.getDate());
            sunday.setDate(sunday.getDate() - day);

            const year = sunday.getFullYear();
            const jan1 = new Date(year, 0, 1);
            const jan1Day = jan1.getDay();

            const firstSunday = new Date(year, 0, 1);
            firstSunday.setDate(firstSunday.getDate() - jan1Day);

            const ww = Math.floor((sunday - firstSunday) / (7 * 24 * 60 * 60 * 1000)) + 1;

            wwBadge.innerText = `WW${ww < 10 ? '0' + ww : ww}.${day}`;
        }
    }

    let scheduleAutoRefreshTimer = null;

    function startAutoRefreshTimer() {
        stopAutoRefreshTimer();
        // Cập nhật trạng thái ca mỗi 15 giây (nhẹ pin/CPU trên mobile, bỏ qua khi app ẩn)
        scheduleAutoRefreshTimer = setInterval(() => {
            if (isScheduleOpen && !document.hidden) {
                if (new Date().toDateString() !== lastRenderedDateString) {
                    // Nếu đã qua ngày mới, render lại toàn bộ để cập nhật cột highlight
                    renderScheduleTable();
                } else {
                    updateCurrentShiftSummary();
                }
            }
        }, 15000);
    }

    function stopAutoRefreshTimer() {
        if (scheduleAutoRefreshTimer) {
            clearInterval(scheduleAutoRefreshTimer);
            scheduleAutoRefreshTimer = null;
        }
    }

    // Tự động xoay ngang 90 độ (.landscape-rotate) bên trong chế độ dọc điện thoại
    function applyAutoRotateOnMobile(enable) {
        const panel = document.getElementById('schedulePanelLeft');
        if (!panel) return;

        if (enable) {
            // Khi mở lịch ca: nếu điện thoại đang ở chế độ dọc (portrait), tự động xoay 90 độ ngang để hiển thị đủ 31 ngày
            const isPortraitPhone = window.innerWidth <= 900 && window.innerHeight >= window.innerWidth;
            if (isPortraitPhone) {
                panel.classList.add('landscape-rotate');
            } else {
                panel.classList.remove('landscape-rotate');
            }
        } else {
            // Khi đóng lịch ca: tắt xoay ngang
            panel.classList.remove('landscape-rotate');
        }
    }

    function toggleSchedulePanel(show) {
        const panel = document.getElementById('schedulePanelLeft');
        const icon = document.getElementById('scheduleArrowIcon');

        isScheduleOpen = typeof show === 'boolean' ? show : !isScheduleOpen;

        if (isScheduleOpen) {
            if (panel) panel.classList.add('open');
            if (icon) icon.textContent = '◀';

            // Tự động xoay ngang trong chế độ dọc điện thoại
            applyAutoRotateOnMobile(true);

            // Tự động đồng bộ Tháng / Năm hiện tại từ màn hình chính (nếu có)
            const mainMonthInput = document.getElementById('month');
            const mainYearInput = document.getElementById('year');
            const selMonth = document.getElementById('selShiftMonth');
            const selYear = document.getElementById('selShiftYear');

            if (mainMonthInput && mainMonthInput.value && selMonth) {
                selMonth.value = mainMonthInput.value;
            }
            if (mainYearInput && mainYearInput.value && selYear) {
                selYear.value = mainYearInput.value;
            }
            if (selYear) selectedYear = parseInt(selYear.value, 10) || selectedYear;
            syncTeamSelectorForYear(selectedYear);

            renderScheduleTable();
            startAutoRefreshTimer();
            setTimeout(scrollToToday, 250);
        } else {
            if (panel) {
                panel.classList.remove('open');
            }
            closeInPanelPicker();
            applyAutoRotateOnMobile(false);
            if (icon) icon.textContent = '▶';
            stopAutoRefreshTimer();
        }
    }

    function scrollToToday() {
        const todayTh = document.querySelector('.schedule-table th.today-col, .schedule-table td.today-col');
        const container = document.querySelector('.schedule-table-container');
        if (todayTh && container) {
            const left = todayTh.offsetLeft - (container.clientWidth / 2) + 20;
            container.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
    }

    // Lắng nghe xoay ngang/dọc vật lý hoặc thay đổi kích thước
    window.addEventListener('resize', () => {
        if (isScheduleOpen) {
            const panel = document.getElementById('schedulePanelLeft');
            if (window.innerWidth > window.innerHeight) {
                // Đã là landscape thật -> bỏ CSS xoay 90 độ
                if (panel) panel.classList.remove('landscape-rotate');
            } else if (window.innerWidth <= 900) {
                if (panel) panel.classList.add('landscape-rotate');
            }
        }
    });

    // Bảng chọn nội bộ (nằm trong panel nên xoay cùng panel, không bao giờ lòi ra ngoài)
    function closeInPanelPicker() {
        const old = document.getElementById('schedInPanelPicker');
        if (old) old.remove();
    }

    function openInPanelPicker(sel, panel) {
        closeInPanelPicker();

        const overlay = document.createElement('div');
        overlay.id = 'schedInPanelPicker';
        overlay.className = 'sched-picker-overlay';

        const box = document.createElement('div');
        box.className = 'sched-picker-box';

        const grid = document.createElement('div');
        grid.className = 'sched-picker-grid';
        if (sel.options.length > 6) grid.classList.add('cols-4');

        Array.from(sel.options).forEach(opt => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sched-picker-item' + (opt.value === sel.value ? ' active' : '');
            btn.textContent = opt.textContent;
            btn.onclick = (ev) => {
                ev.stopPropagation();
                if (sel.value !== opt.value) {
                    sel.value = opt.value;
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                }
                closeInPanelPicker();
            };
            grid.appendChild(btn);
        });

        box.appendChild(grid);
        overlay.appendChild(box);
        overlay.addEventListener('click', (ev) => {
            if (ev.target === overlay) closeInPanelPicker();
        });
        panel.appendChild(overlay);
    }

    // Khởi tạo Event Listeners
    function initScheduleListeners() {
        const btnToggleLeft = document.getElementById('btnToggleSchedule');
        const btnMainSchedule = document.getElementById('btnMainSchedule');
        const btnClose = document.getElementById('btnCloseSchedulePanel');
        const selTeam = document.getElementById('selShiftTeam');
        const selMonth = document.getElementById('selShiftMonth');
        const selYear = document.getElementById('selShiftYear');
        const mainMonth = document.getElementById('month');
        const mainYear = document.getElementById('year');

        if (btnToggleLeft) {
            btnToggleLeft.onclick = () => toggleSchedulePanel();
        }

        if (btnMainSchedule) {
            btnMainSchedule.onclick = () => toggleSchedulePanel(true);
        }

        if (btnClose) {
            btnClose.onclick = () => toggleSchedulePanel(false);
        }

        if (selTeam) {
            selTeam.value = selectedTeam;
            selTeam.onchange = () => renderScheduleTable();
        }

        if (selMonth) {
            selMonth.value = selectedMonth;
            selMonth.onchange = () => renderScheduleTable();
        }

        if (selYear) {
            selYear.value = selectedYear;
            syncTeamSelectorForYear(selectedYear);
            selYear.onchange = () => {
                selectedYear = parseInt(selYear.value, 10) || selectedYear;
                syncTeamSelectorForYear(selectedYear);
                renderScheduleTable();
            };
        } else {
            syncTeamSelectorForYear(selectedYear);
        }

        // Khi panel đang xoay 90 độ, menu <select> gốc của hệ điều hành KHÔNG xoay theo
        // -> bung ra ngoài màn hình. Thay bằng bảng chọn nội bộ nằm trong panel.
        [selTeam, selMonth, selYear].forEach(sel => {
            if (!sel) return;
            const intercept = (e) => {
                const panel = document.getElementById('schedulePanelLeft');
                if (!panel || !panel.classList.contains('landscape-rotate')) return;
                e.preventDefault();
                e.stopPropagation();
                sel.blur();
                openInPanelPicker(sel, panel);
            };
            sel.addEventListener('mousedown', intercept);
            sel.addEventListener('touchstart', intercept, { passive: false });
            sel.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') intercept(e);
            });
        });

        // Lắng nghe sự kiện đổi Tháng/Năm ở màn hình chính để tự động đồng bộ lịch
        if (mainMonth) {
            mainMonth.addEventListener('change', () => {
                if (selMonth && mainMonth.value) {
                    selMonth.value = mainMonth.value;
                    if (isScheduleOpen) renderScheduleTable();
                }
            });
        }

        if (mainYear) {
            mainYear.addEventListener('change', () => {
                if (selYear && mainYear.value) {
                    selYear.value = mainYear.value;
                    selectedYear = parseInt(selYear.value, 10) || selectedYear;
                    syncTeamSelectorForYear(selectedYear);
                    if (isScheduleOpen) renderScheduleTable();
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initScheduleListeners);
    } else {
        initScheduleListeners();
    }

    // Expose global helper
    window.toggleSchedulePanel = toggleSchedulePanel;

})();
