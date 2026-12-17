// 모바일 제휴스키샵의 밑줄을 설명 마지막 줄에 맞춘다.
(function () {
    var descriptions = document.querySelectorAll('#shop .partner-desc');
    var mobileScreen = window.matchMedia('(max-width: 768px)');
    var textRange = document.createRange();

    // 마지막 줄의 글자 위치와 너비를 밑줄에 반영한다.
    function alignPartnerUnderlines() {
        if (!mobileScreen.matches) {
            return;
        }

        descriptions.forEach(function (description) {
            textRange.selectNodeContents(description);
            var textBoxes = textRange.getClientRects();
            if (!textBoxes.length) {
                return;
            }

            var lastBox = textBoxes[textBoxes.length - 1];
            var lineMiddle = (lastBox.top + lastBox.bottom) / 2;
            var lineLeft = lastBox.left;
            var lineRight = lastBox.right;

            for (var index = textBoxes.length - 2; index >= 0; index--) {
                var box = textBoxes[index];
                if (box.top >= lineMiddle || box.bottom <= lineMiddle) {
                    break;
                }
                lineLeft = Math.min(lineLeft, box.left);
                lineRight = Math.max(lineRight, box.right);
            }

            var bounds = description.getBoundingClientRect();
            var barWidth = Math.min(lineRight - lineLeft, bounds.width * 0.55);
            var rightInset = Math.max(0, bounds.right - lineRight);
            description.style.setProperty('--partner-bar-width', barWidth + 'px');
            description.style.setProperty('--partner-bar-inset', rightInset + 'px');
        });
    }

    alignPartnerUnderlines();
    window.addEventListener('resize', alignPartnerUnderlines);
    if (document.fonts) {
        document.fonts.ready.then(alignPartnerUnderlines);
    }
})();

(function () {
  var wrapper = document.querySelector('#visual .visual-swiper .swiper-wrapper');
  var count = wrapper ? wrapper.children.length : 0;
  var loopOK = count >= 4;

  new Swiper('.visual-swiper', {
    loop: loopOK,
    rewind: !loopOK,                                   // 3장일 땐 자연스런 왕복
    autoplay: { delay: 3500, disableOnInteraction: false },
    centeredSlides: true,
    slidesPerView: 'auto',                             // ★ 슬라이드 폭을 CSS(960px)에 따름
    spaceBetween: 0,                                   // 여백 0
    speed: 900,
		/*
    pagination: { el: '.swiper-pagination', clickable: true },
    navigation: { nextEl: '.swiper-btn.next', prevEl: '.swiper-btn.prev' },
	*/
    watchOverflow: true,
    a11y: { enabled: true }
  });
 
})();


jQuery(function($){

  // 초기 세팅: 닫아둠(높이0, 패딩0, 투명0)
  $('#faq .faq-a').each(function(){
    var $a = $(this);
    // 원래 패딩 저장
    $a.data('pt', parseInt($a.css('padding-top'))  || 0);
    $a.data('pb', parseInt($a.css('padding-bottom')) || 0);
    // 닫힌 상태로 세팅
    $a.css({
      height: 0,
      paddingTop: 0,
      paddingBottom: 0,
      opacity: 0,
      overflow: 'hidden'
    }).attr('aria-hidden','true');
  });

  function smoothOpen($ans){
    var pt = $ans.data('pt'), pb = $ans.data('pb');

    // 목표 높이 측정: 일시적으로 auto로 만들어서 실제 높이 구함
    $ans.stop(true, false)
        .css({height:'auto', paddingTop:pt, paddingBottom:pb, opacity:1});
    var targetH = $ans.outerHeight();

    // 다시 0으로 되돌려놓고 애니메이션 시작
    $ans.css({height:0, paddingTop:0, paddingBottom:0, opacity:0})
        .attr('aria-hidden','false')
        .animate(
          {height: targetH, paddingTop: pt, paddingBottom: pb, opacity: 1},
          320, 'swing',
          function(){ $ans.css({height:'auto', overflow:'visible'}); }
        );
  }

  function smoothClose($ans){
    var pt = $ans.data('pt'), pb = $ans.data('pb');
    var curH = $ans.outerHeight();

    $ans.stop(true, false)
        .css({height: curH, overflow:'hidden'})
        .animate(
          {height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0},
          280, 'swing',
          function(){ $ans.attr('aria-hidden','true'); }
        );
  }

  $('#faq .faq-q').on('click', function(){
    var $btn  = $(this);
    var $item = $btn.closest('.faq-item');
    var $ans  = $item.find('.faq-a');
    var open  = $btn.attr('aria-expanded') === 'true';

    // 열려있는 다른 항목 닫기
    $('#faq .faq-q[aria-expanded="true"]').not($btn).each(function(){
      var $b = $(this), $a = $b.closest('.faq-item').find('.faq-a');
      $b.attr('aria-expanded','false')
        .find('.ico i').removeClass('xi-minus').addClass('xi-plus');
      smoothClose($a);
    });

    if(open){
      $btn.attr('aria-expanded','false');
      $btn.find('.ico i').removeClass('xi-minus').addClass('xi-plus');
      smoothClose($ans);
    }else{
      $btn.attr('aria-expanded','true');
      $btn.find('.ico i').removeClass('xi-plus').addClass('xi-minus');
      smoothOpen($ans);
    }
  });

/**
 * 마퀴 트랙을 2배로 복제하고, 실제 총폭에 맞춰 애니메이션 시간을 자동 계산
 * data-speed = px/sec (기본 80)
 */

  function buildMarquee($marquee){
	  var $track = $marquee.find('.marquee-track');
	  if(!$track.length) return;

	  // 원본 백업 후 초기화(리사이즈 대응)
	  if(!$track.data('origin')) $track.data('origin', $track.html());
	  $track.html($track.data('origin'));

	  // 트랙을 2배로 이어붙임 → [원본][복제본]
	  $track.append($track.html());

	  // ===== 1) 원본 1세트의 총폭(px) 계산 =====
	  var gap = parseInt(getComputedStyle($marquee[0]).getPropertyValue('--gap')) || 10;
	  var $items = $track.children();
	  var half = Math.floor($items.length / 2); // 이어붙인 절반이 원본

	  var total = 0;
	  for (var i = 0; i < half; i++) {
		var w = $items.eq(i).outerWidth(); // width + padding + border
		total += (i ? gap : 0) + w;
	  }

	  // ===== 2) "항상 일정한 속도" (px/sec 고정) =====
	  var pxPerSec = 40; //

	  // 한 바퀴 도는 시간(초) = 이동거리 / 속도
	  var sec = total / pxPerSec;

	  // ===== 3) CSS 변수로 거리 & 시간 넘기기 =====
	  // 이동 거리: -total px (원본 한 세트 길이만큼 왼쪽으로)
	  $marquee[0].style.setProperty('--move', (-total) + 'px');
	  // 애니메이션 시간
	  $marquee[0].style.setProperty('--dur', sec + 's');
	}


  function rebuildAll(){
    $('.marquee').each(function(){
      buildMarquee($(this));
    });
  }

  // 초기 & 이미지 로드 후 & 리사이즈 대응
  rebuildAll();
  $(window).on('load', rebuildAll);

  var t;
  $(window).on('resize', function(){
    clearTimeout(t);
    t = setTimeout(rebuildAll, 100);
  });

  // 선택: 마우스 오버 시 잠깐 멈추기
  $('#reviews .marquee').on('mouseenter', function(){
    $(this).find('.marquee-track').addClass('paused');
  }).on('mouseleave', function(){
    $(this).find('.marquee-track').removeClass('paused');
  });

});