/* SB아카데미 개선판 — 강사 찾기와 강습 신청
 * 실제 사이트는 teacher_reserve.php(mode=search / mode=reserve)로 그날 가능한 강사를 찾고 신청을 받는다.
 * 미리보기(github.io)에서는 그 서버를 부를 수 없어서, 강사 찾기는 이 페이지의 강사 소개 카드에서 종목에 맞는 강사를 모아
 * 보여 주고, 신청 내용은 어디에도 보내지 않는다. 신청 폼의 이름은 기존 신청과 같다(subject, date, time, it_id, lr_level,
 * lr_price, lr_name, lr_tel, lr_shop, lr_person, lr_lift_hours, lr_lift_adult, lr_lift_child, lr_rent_gear, lr_rent_wear, memo, agree).
 */
(function () {
    // 강사 레벨별 팀당 강습료와 최대 인원(기존 사이트 기준: 레벨2는 1:3까지)
    var LEVELS = {
        2: { title: 'LEVEL2 · TEACHING2 강사', price: 220000, maxPeople: 3 },
        1: { title: 'LEVEL1 · TEACHING1 강사', price: 170000, maxPeople: 5 }
    };
    var TIMES = { '오전': '오전 09:00–12:00', '오후': '오후 13:00–16:00', '야간': '야간 18:00–21:00' };
    var WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

    var header = document.querySelector('.site-header');
    var menuButton = header.querySelector('.menu-button');
    var quickSearch = document.getElementById('quick-search');
    var searchForm = document.getElementById('search-form');
    var results = document.getElementById('results');
    var resultsSummary = document.getElementById('results-summary');
    var resultsList = document.getElementById('results-list');
    var applyForm = document.getElementById('apply-form');
    var applyFields = applyForm.elements;
    var applyError = applyForm.querySelector('.form-error');
    var applyDone = document.getElementById('apply-done');
    var summaryTeacher = document.getElementById('summary-teacher');
    var summaryList = document.getElementById('summary-list');
    var summaryTotal = document.getElementById('summary-total');
    var summaryEach = document.getElementById('summary-each');
    var search = null;          // 마지막으로 찾은 조건 { subject, date, time }
    var teacher = null;         // 고른 강사
    var teachersById = {};

    function won(amount) {
        return amount.toLocaleString('ko-KR') + '원';
    }

    function formatDate(value) {
        var date = new Date(value + 'T00:00:00');
        return (date.getMonth() + 1) + '월 ' + date.getDate() + '일 (' + WEEKDAY_NAMES[date.getDay()] + ')';
    }

    function fillList(list, rows) {
        list.innerHTML = '';
        rows.forEach(function (row) {
            var term = document.createElement('dt');
            var detail = document.createElement('dd');
            term.textContent = row[0];
            detail.textContent = row[1];
            list.appendChild(term);
            list.appendChild(detail);
        });
    }

    // 휴대폰 메뉴
    menuButton.addEventListener('click', function () {
        var open = header.classList.toggle('is-open');
        menuButton.setAttribute('aria-expanded', String(open));
    });
    header.querySelector('.main-nav').addEventListener('click', function (event) {
        if (!event.target.closest('a')) return;
        header.classList.remove('is-open');
        menuButton.setAttribute('aria-expanded', 'false');
    });

    // 강습일은 기존 사이트처럼 내일부터, 저녁 8시가 넘으면 모레부터 고를 수 있다.
    function firstLessonDate() {
        var date = new Date();
        date.setDate(date.getDate() + (date.getHours() >= 20 ? 2 : 1));
        return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
    }
    document.querySelectorAll('[data-lesson-date]').forEach(function (input) {
        input.min = firstLessonDate();
    });

    function readSearch(form) {
        var fields = form.elements;
        var problems = [
            [!fields.subject.value, '강습종목을 골라 주세요.', fields.subject],
            [!fields.date.value, '강습일자를 골라 주세요.', fields.date],
            [fields.date.value && fields.date.value < fields.date.min, '강습일자는 ' + formatDate(fields.date.min) + '부터 고를 수 있습니다.', fields.date],
            [!fields.time.value, '강습시간을 골라 주세요.', fields.time]
        ].filter(function (problem) { return problem[0]; });
        form.querySelector('.form-error').textContent = problems.length ? problems[0][1] : '';
        if (problems.length) {
            problems[0][2].focus();
            return null;
        }
        return { subject: fields.subject.value, date: fields.date.value, time: fields.time.value };
    }

    // 미리보기: 강사 소개 카드에서 종목에 맞는 강사를 모은다. 실제 사이트에서는 그날 일정이 비어 있는 강사를 서버가 돌려준다.
    function findTeachers(subject) {
        var cards = Array.prototype.slice.call(document.querySelectorAll('[data-teacher]'));
        return cards.filter(function (card) {
            return card.getAttribute('data-subjects').indexOf(subject) !== -1;
        }).map(function (card) {
            return {
                id: card.getAttribute('data-id'),
                name: card.getAttribute('data-name'),
                level: Number(card.getAttribute('data-level')),
                years: card.getAttribute('data-years'),
                subjects: card.getAttribute('data-subjects'),
                photo: card.querySelector('img').getAttribute('src')
            };
        });
    }

    function renderResults(found) {
        resultsList.innerHTML = '';
        teachersById = {};
        if (found.length === 0) {
            resultsList.innerHTML = '<p class="results-empty">선택하신 조건에 맞는 강사가 없습니다. 다른 날짜나 시간으로 다시 찾아 주세요.</p>';
            return;
        }
        [2, 1].forEach(function (level) {
            var group = found.filter(function (item) { return item.level === level; });
            if (group.length === 0) return;
            var section = document.createElement('section');
            section.className = 'pick-group';
            section.innerHTML = '<div class="pick-head"><h3></h3><p>팀당 <strong></strong> · 최대 <span></span>명</p></div><div class="pick-grid"></div>';
            section.querySelector('h3').textContent = LEVELS[level].title + ' ' + group.length + '명';
            section.querySelector('strong').textContent = won(LEVELS[level].price);
            section.querySelector('.pick-head span').textContent = LEVELS[level].maxPeople;
            group.forEach(function (item) {
                teachersById[item.id] = item;
                var pick = document.createElement('label');
                pick.className = 'pick';
                pick.innerHTML = '<input type="radio" name="pick_teacher"><img alt="" width="54" height="68"><span><span class="pick-name"></span><span class="pick-meta"></span></span>';
                pick.querySelector('input').value = item.id;
                pick.querySelector('img').src = item.photo;
                pick.querySelector('.pick-name').textContent = item.name + ' 강사';
                pick.querySelector('.pick-meta').textContent = '경력 ' + item.years + ' · ' + item.subjects.replace('스키 / 스노우보드', '스키·보드');
                section.querySelector('.pick-grid').appendChild(pick);
            });
            resultsList.appendChild(section);
        });
    }

    function runSearch(values) {
        search = values;
        teacher = null;
        var found = findTeachers(values.subject);
        renderResults(found);
        resultsSummary.textContent = formatDate(values.date) + ' ' + TIMES[values.time] + ' · ' + values.subject + ' 강사 ' + found.length + '명';
        results.hidden = false;
        applyForm.hidden = true;
        applyDone.hidden = true;
        results.scrollIntoView({ block: 'start' });
    }

    quickSearch.addEventListener('submit', function (event) {
        event.preventDefault();
        var values = readSearch(quickSearch);
        if (!values) return;
        Object.keys(values).forEach(function (name) { searchForm.elements[name].value = values[name]; });
        runSearch(values);
    });
    searchForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var values = readSearch(searchForm);
        if (values) runSearch(values);
    });

    // 강사를 고르면 레벨에 맞춰 인원 선택지(레벨2는 3명까지)와 신청 내용을 바꾼다.
    function buildPersonOptions(maxPeople) {
        var person = applyFields.lr_person;
        var previousCount = Number(person.value.split(':')[1]);
        person.innerHTML = '<option value="">강습 인원 선택</option>';
        for (var count = 1; count <= maxPeople; count++) {
            var option = document.createElement('option');
            option.value = '1:' + count;
            option.textContent = '강사 1명 : 강습생 ' + count + '명';
            person.appendChild(option);
        }
        person.value = previousCount <= maxPeople ? '1:' + previousCount : '';
    }

    function updateSummary() {
        var level = LEVELS[teacher.level];
        var people = Number(applyFields.lr_person.value.split(':')[1]) || 0;
        var each = level.price / people;
        summaryTeacher.innerHTML = '<img alt="" width="48" height="60"><div><strong></strong><span></span></div>';
        summaryTeacher.querySelector('img').src = teacher.photo;
        summaryTeacher.querySelector('strong').textContent = teacher.name + ' 강사';
        summaryTeacher.querySelector('span').textContent = 'LEVEL' + teacher.level + ' · 경력 ' + teacher.years;
        fillList(summaryList, [
            ['종목', search.subject],
            ['날짜', formatDate(search.date)],
            ['시간', TIMES[search.time]],
            ['인원', people ? '강사 1명 : 강습생 ' + people + '명' : '선택 전']
        ]);
        summaryTotal.textContent = won(level.price);
        summaryEach.textContent = people > 1 ? '1인당 ' + (Number.isInteger(each) ? '' : '약 ') + won(Math.round(each)) : '';

        applyFields.subject.value = search.subject;
        applyFields.date.value = search.date;
        applyFields.time.value = search.time;
        applyFields.it_id.value = teacher.id;
        applyFields.lr_level.value = teacher.level;
        applyFields.lr_price.value = level.price;
    }

    resultsList.addEventListener('change', function (event) {
        teacher = teachersById[event.target.value];
        resultsList.querySelectorAll('.pick').forEach(function (pick) {
            pick.classList.toggle('is-selected', pick.contains(event.target));
        });
        buildPersonOptions(LEVELS[teacher.level].maxPeople);
        applyForm.hidden = false;
        applyDone.hidden = true;
        updateSummary();
    });
    applyFields.lr_person.addEventListener('change', updateSummary);

    applyFields.lr_tel.addEventListener('input', function () {
        var digits = applyFields.lr_tel.value.replace(/\D/g, '').slice(0, 11);
        var middleLength = digits.length === 10 ? 3 : 4;
        var parts = [digits.slice(0, 3), digits.slice(3, 3 + middleLength), digits.slice(3 + middleLength)];
        applyFields.lr_tel.value = parts.filter(Boolean).join('-');
    });

    applyForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var phoneDigits = applyFields.lr_tel.value.replace(/\D/g, '');
        var problems = [
            [!applyFields.lr_name.value.trim(), '성함을 적어 주세요.', applyFields.lr_name],
            [!/^01\d{8,9}$/.test(phoneDigits), '연락처를 010-0000-0000 형식으로 적어 주세요.', applyFields.lr_tel],
            [!applyFields.lr_shop.value, '이용하실 스키샵을 골라 주세요.', applyFields.lr_shop],
            [!applyFields.lr_person.value, '강습 인원을 골라 주세요.', applyFields.lr_person],
            [!applyFields.agree.checked, '개인정보 수집 및 이용에 동의해 주세요.', applyFields.agree]
        ].filter(function (problem) { return problem[0]; });
        if (problems.length) {
            applyError.textContent = problems[0][1];
            problems[0][2].focus();
            return;
        }
        applyError.textContent = '';

        // 미리보기라 여기서 멈춘다. 실제 사이트에서는 이 폼을 mode=reserve와 함께 teacher_reserve.php로 보낸다.
        var liftHours = applyFields.lr_lift_hours.value;
        var rentalCount = Number(applyFields.lr_rent_gear.value) + Number(applyFields.lr_rent_wear.value);
        fillList(document.getElementById('apply-result'), [
            ['강사', teacher.name + ' 강사 (LEVEL' + teacher.level + ')'],
            ['강습', search.subject + ' · ' + formatDate(search.date) + ' ' + TIMES[search.time]],
            ['인원', applyFields.lr_person.selectedOptions[0].textContent],
            ['강습료', won(LEVELS[teacher.level].price)],
            ['예약자', applyFields.lr_name.value.trim() + ' · ' + applyFields.lr_tel.value],
            ['스키샵', applyFields.lr_shop.selectedOptions[0].textContent],
            ['리프트권', liftHours ? liftHours + ' · 대인 ' + applyFields.lr_lift_adult.value + '명 · 소인 ' + applyFields.lr_lift_child.value + '명' : '선택 안 함'],
            ['렌탈', rentalCount ? '장비 ' + applyFields.lr_rent_gear.value + '명 · 의류 ' + applyFields.lr_rent_wear.value + '명' : '선택 안 함']
        ]);
        applyForm.hidden = true;
        applyDone.hidden = false;
        applyDone.scrollIntoView({ block: 'center' });
        applyDone.focus({ preventScroll: true });
    });

    // 화면 아래쪽 제목·카드는 스크롤해서 보일 때 아래에서 올라오며 나타난다. 처음부터 보이는 것은 그대로 둔다.
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.remove('is-waiting');
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -8% 0px' });
        document.querySelectorAll('.reveal').forEach(function (element) {
            if (element.getBoundingClientRect().top < window.innerHeight) return;
            element.classList.add('is-waiting');
            observer.observe(element);
        });
    }
})();

