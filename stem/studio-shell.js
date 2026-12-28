(()=>{
  const $=id=>document.getElementById(id);
  const paths={
    simToggle:'M3 6h8m4 0h6M3 12h2m4 0h12M3 18h11m4 0h3M11 4v4h4V4zM5 10v4h4v-4zM14 16v4h4v-4z',
    arenaToggle:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    debugToggle:'M7 8h10v8a5 5 0 0 1-10 0zM9 8V6a3 3 0 0 1 6 0v2M7 10 3 7M7 14H2M7 17l-4 3M17 10l4-3M17 14h5M17 17l4 3M12 13v7',
    judgeToggle:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3q0 7 5 7M17 5h4q0 7-5 7M12 14v6M7 21h10',
    guides:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    device:'M12 21V3m-3 3 3-3 3 3M6 10v4l6 4m6-10v4l-6 3M5 9h2v2H5zM17 7h2v2h-2z',
    reset:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
    clear:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
    boardName:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
    blocksTab:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    cppTab:'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
    pyTab:'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',
    generate:'M4 9a8 8 0 0 1 14-3l2 3m0-6v6h-6m6 6a8 8 0 0 1-14 3l-2-3m0 6v-6h6',
    expandView:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    run:'M6 4l14 8-14 8z',stop:'M6 6h12v12H6z',
    driver:'M3 7h12v10H3zM15 10l6-3v10l-6-3z',
    overview:'M4 4h16v16H4zM4 12h16M12 4v16',
    beamToggle:'M3 12h5m3-4a6 6 0 0 1 0 8m4-11a10 10 0 0 1 0 14m4-16a14 14 0 0 1 0 18',
    stage:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10',
  };
  const icon=id=>'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="'+(['run','stop'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>';
  for(const k of Object.keys(paths)){
    const el=k==='stage'?document.querySelector('.simulator h2'):$(k);
    el.insertAdjacentHTML('afterbegin',icon(k));
  }
  const camera=document.querySelector('.cameraBar');
  $('generate').title='Dùng mã từ khối';
  $('generate').setAttribute('aria-label','Dùng mã từ khối');
  camera.append($('flat'),$('orbit'),$('driver'),$('overview'));
  document.querySelector('.views').prepend($('track'));
  $('guides').onclick=()=>$('manuals').scrollIntoView();
  document.querySelectorAll('#manuals details').forEach(d=>d.open=false);
  const expand=$('expandView');
  function focusArena(on){
    document.body.classList.toggle('focusArena',on);
    expand.setAttribute('aria-pressed',on);
    expand.title=on?'Thu nhỏ sa bàn':'Phóng to sa bàn';
    expand.setAttribute('aria-label',expand.title);
  }
  expand.onclick=()=>focusArena(!document.body.classList.contains('focusArena'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')focusArena(false)});
  for(const name of ['arena','sim','debug','judge']){
    const panel=$(name+'Panel');
    new MutationObserver(()=>$(name+'Toggle').setAttribute('aria-expanded',!panel.hidden))
      .observe(panel,{attributes:true,attributeFilter:['hidden']});
  }
})();

function decorateStudioToolbox(){
  const glyphs=[
    'M6 3l14 9-14 9z',
    'M4 7h16v13H4zM12 7V3m-2 0h4M8 12v2m8-2v2M2 11v5m20-5v5',
    'M5 3L2 8l5 6h10l5-6-3-5M9 14v7h6v-7',
    'M2 17h4l4-10 4 12 3-7h5',
    'M12 21V10m0 4L4 6m0 5V6h5m3 8 8-8m-5 0h5v5',
    'M3 13V3h18v18H3v-4h8V8h5v8M3 8h4',
    'M2 19h20L12 4zM8 19a4 4 0 0 0-2-4',
    'M3 6h18v12H3zM7 3v3m5-3v3m5-3v3M7 18v3m5-3v3m5-3v3',
    'M4 3h5v5H4zM15 16h5v5h-5zM4 16h5v5H4zM6 8v8m0-4h11v4',
    'M5 7h14l-3-3m3 3-3 3M19 17H5l3-3m-3 3 3 3',
    'M3 7h7M6.5 3.5v7M14 7h7M4 15l5 5m-5 0 5-5m5 1h7m-7 4h7',
    'M4 8V4h16v4m-8-4v16m-4 0h8',
    'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
    'M6 3H3v18h3m12 0h3V3h-3M9 9l6 6m-6 0 6-6',
    'M5 20q4 0 5-8t5-8M6 10h9m0 4 6 6m-6 0 6-6',
    'M3 10h3v4H3zM10 8a6 6 0 0 1 0 8m4-11a10 10 0 0 1 0 14m4-16a14 14 0 0 1 0 18',
    'M9 18h6M10 21h4M8 15C0 5 10 3 12 3s12 2 4 12z'
  ];
  const colors=['#098571','#256ac1','#8c49ce','#c93c81','#bd5716','#7650be','#007e98','#256ac1','#7956b8','#34874c','#3965ce','#13856e','#bd514c','#b5640a','#9954b6','#007e98','#b141a2'];
  document.querySelectorAll('#blocks .blocklyToolboxCategoryLabel').forEach((label,i)=>{
    if(!glyphs[i])return;
    label.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" stroke="'+colors[i]+'" stroke-width="1.9" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyphs[i]+'"/></svg>');
  });
}
