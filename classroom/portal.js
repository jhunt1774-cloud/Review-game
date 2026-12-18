(()=>{
 const $=id=>document.getElementById(id),main=$('quick-teach'),screen=$('teacher');
 if(!main)return;
 const nav=document.createElement('nav');nav.id='teacher-hub';nav.setAttribute('aria-label','Teacher dashboard');
 const items=[
  ['My reviews','Open, organize or back up','my-reviews'],
  ['Create review','Choose standards and question counts','qt-empty'],
  ['Question library','Combine individual questions','question-library'],
  ['Import questions','Drop a file or paste a quiz','qt-direct'],
  ['Choose standards','Add questions to the current draft','skill-open'],
  ['Student results','Review practice reports','qt-results']
 ];
 const heading=screen.querySelector('h2');heading.textContent='Teacher dashboard';
 const home=document.createElement('button');home.id='portal-home';home.textContent='Dashboard';
 screen.querySelector('.teacher-heading').append(home);
 function dashboard(){
  main.classList.add('at-home');main.classList.remove('importing');home.hidden=true;
  heading.textContent='Teacher dashboard';
  screen.scrollIntoView({block:'start'})
 }
 function workspace(label){
  main.classList.remove('at-home');home.hidden=false;heading.textContent=label
 }
 for(const [title,desc,id] of items){
  const b=document.createElement('button'),small=document.createElement('small');
  b.id='portal-'+id;b.textContent=title;small.textContent=desc;b.append(small);
  b.onclick=()=>{
   workspace(title);main.classList.toggle('importing',id==='qt-direct');
   if(id==='qt-direct'){$('qt-direct').focus();return}
   $(id).click();
   if(id==='qt-empty'){$('skill-open').click()}
  };
  nav.append(b)
 }
 $('recovery-bar').after(nav);
 home.onclick=()=>{
  if(main.classList.contains('reviewing')){if(!confirm('Close this import without saving it?'))return;$('lesson-stop').click();if(main.classList.contains('reviewing'))return}
  if(!screen.classList.contains('qt-simple'))$('qt-back').click();
  dashboard()
 };
 $('recover-open').addEventListener('click',()=>workspace('Recovered review'));
 document.title='Forest Path · Teacher dashboard';
 const gate=$('teacher-access');
 const welcome=document.createElement('section');
 welcome.id='portal-welcome';
 welcome.innerHTML='<span>FOREST PATH</span><h1>Teacher workspace</h1><p>Create a review, share it with your class and check results.</p><button type="button" class="primary">Open dashboard</button>';
 $('title').before(welcome);
 welcome.querySelector('button').onclick=()=>$('teacher-open').click();
 $('teacher-back').textContent='Lock dashboard';
 $('teacher-open').textContent='Open teacher dashboard';
 gate.addEventListener('close',()=>{$('teacher-code').value='';if(!screen.hidden)return;welcome.querySelector('button').focus()});
 $('teacher-access-cancel').onclick=()=>gate.close();
 $('teacher-back').addEventListener('click',()=>{if(screen.hidden)welcome.querySelector('button').focus()});
 new MutationObserver(()=>{if(!screen.hidden)dashboard()}).observe(screen,{attributes:true,attributeFilter:['hidden']});
 dashboard();$('teacher-open').click()
})();