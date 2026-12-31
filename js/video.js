/* Launch video: no MP4 request until the play button is clicked.
   Phones (<=640px) get the vertical cut, wider screens the wide cut. */
(function(){'use strict';
document.querySelectorAll('.lv-play').forEach(function(b){
  b.addEventListener('click',function(){
    var tall=window.matchMedia('(max-width: 640px)').matches;
    var v=document.createElement('video');
    v.className='lv-video';
    v.controls=true;
    v.playsInline=true;
    v.src=tall?b.dataset.tall:b.dataset.wide;
    v.setAttribute('aria-label','46 second tour of osamazaidi.com');
    b.replaceWith(v);
    v.focus();
    var p=v.play();
    if(p)p.catch(function(){});
  });
});
})();
