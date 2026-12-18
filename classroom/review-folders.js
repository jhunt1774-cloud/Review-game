// Folder paths live only in the teacher library, never in a student assignment.
window.reviewFolders=function({browse,button}){
 const $=id=>document.getElementById(id),L=TeacherSetLibrary;
 let path='';
 const host=document.createElement('div');$('review-tools').prepend(host);
 host.innerHTML=`<nav id="folder-path" aria-label="Review folder"></nav>
 <div class="qt-top"><button id="folder-new">New folder</button><button id="folder-rename">Rename</button><button id="folder-delete">Delete empty folder</button></div>
 <form id="folder-form" hidden><label>Folder name<input id="folder-name" required maxlength="80" autocomplete="off"></label><button class="primary" id="folder-submit">Create</button><button type="button" id="folder-cancel">Cancel</button></form>
 <div id="folder-children" style="max-height:145px;overflow:auto;margin:8px 0"></div>
 <div id="folder-move" hidden><label id="move-label" for="move-to"></label><select id="move-to"></select><button id="move-submit">Move here</button><button id="move-cancel">Cancel</button></div>
 <div id="folder-message" role="status"></div>`;
 const message=text=>$('folder-message').textContent=text;
 let rename=false,moving='';
 function go(next){
  path=next;$('qt-search').value='';$('folder-form').hidden=$('folder-move').hidden=true;
  message('');$('review-note').textContent='';browse()
 }
 function edit(mode){
  rename=mode;$('folder-move').hidden=true;$('folder-form').hidden=false;
  $('folder-name').value=rename?path.split('/').pop():'';
  $('folder-submit').textContent=rename?'Rename':'Create';
  message('');$('folder-name').focus();$('folder-name').select()
 }
 $('folder-new').onclick=()=>edit(false);
 $('folder-rename').onclick=()=>edit(true);
 $('folder-cancel').onclick=()=>$('folder-form').hidden=true;
 $('folder-form').onsubmit=ev=>{
  ev.preventDefault();
  try{const name=$('folder-name').value;go(rename?L.changeFolder(path,name):L.createFolder(path,name))}
  catch(err){message(err.message)}
 };
 $('folder-delete').onclick=()=>{
  try{if(confirm('Remove the empty folder “'+path+'”?'))go(L.changeFolder(path,null))}
  catch(err){message(err.message)}
 };
 $('move-cancel').onclick=()=>$('folder-move').hidden=true;
 $('move-submit').onclick=()=>{
  try{const next=$('move-to').value;L.moveReview(moving,next);go(next);message('Review moved.')}
  catch(err){message(err.message)}
 };
 function destination(opened){
  const where=s=>s?s.replaceAll('/',' › '):'All reviews';
  const current=opened&&L.tree().locations[opened.libraryId]||'';
  $('save-path').textContent=opened?'Editing in '+where(current)+(current!==path?' · Copy to '+where(path):''):'Save in '+where(path)
 }
 function render(all,opened){
  const data=L.tree(),paths=data.paths.sort((a,b)=>a.localeCompare(b));
  if(!paths.includes(path))path='';
  destination(opened);
  $('folder-rename').hidden=$('folder-delete').hidden=!path;
  const nav=$('folder-path'),list=$('folder-children');
  nav.replaceChildren(button('All reviews',()=>go('')));
  if(path)path.split('/').forEach((part,i,parts)=>nav.append(' › ',button(part,()=>go(parts.slice(0,i+1).join('/')))));
  list.replaceChildren();
  const saved=all.filter(s=>!s.builtin);
  for(const p of paths.filter(x=>L.parent(x)===path)){
   const count=saved.filter(s=>{const place=data.locations[s.id]||'';return place===p||place.startsWith(p+'/')}).length;
   const b=button('📁 '+p.split('/').pop()+' · '+count,()=>go(p));b.style.cssText='width:100%;text-align:left;margin:2px 0;overflow-wrap:anywhere';list.append(b)
  }
  $('review-backup').disabled=!paths.length&&!saved.length;
  return {
   location:id=>data.locations[id]||'',
   move:item=>button('Move',()=>{
    moving=item.id;$('folder-form').hidden=true;$('folder-move').hidden=false;
    $('move-label').textContent='Move “'+item.lesson.name+'” to';
    $('move-to').replaceChildren(...['',...paths].map(x=>new Option(x.replaceAll('/',' › ')||'All reviews',x)));
    $('move-to').value=data.locations[moving]||'';$('move-to').focus();$('move-to').scrollIntoView({block:'center'})
   })
  }
 }
 return {render,destination,current:()=>path,go}
};
