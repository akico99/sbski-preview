$(function(){
  var $header = $('#hd');
  var $mBtn   = $('#m_navBtn');
  var $mGnb   = $('#mGnb');
  var $overlay = $('.m-gnb-overlay');
  var $close  = $('.m-gnb-close');

  // 헤더 스크롤 색상 전환
  function headerScroll(){
    if($(window).scrollTop() > 10) $header.addClass('scrolled');
    else $header.removeClass('scrolled');
  }
  $(window).on('scroll', headerScroll);
  headerScroll();

  // 메뉴 열기
  $mBtn.on('click', function(){
    $mGnb.addClass('open');
    $overlay.addClass('show');
  });

  // 닫기
  function closeMenu(){
    $mGnb.removeClass('open');
    $overlay.removeClass('show');
  }
  $close.on('click', closeMenu);
  $overlay.on('click', closeMenu);

  // 스무스 스크롤
  $('a[data-scroll]').on('click', function(e){
    var targetId = $(this).attr('href').replace('#','');
    var $target  = $('#'+targetId);

    if($target.length){
      e.preventDefault();
      var top = $target.offset().top - $header.outerHeight();
      $('html,body').stop(true,true).animate({scrollTop: top}, 700, 'swing');

      // 모바일 메뉴일 경우 닫기
      closeMenu();
    }
  });
});
