const modal=document.getElementById('photo-dialog');
const modalImg=document.getElementById('photo-view');
const modalTitle=document.getElementById('photo-title');
document.querySelectorAll('[data-photo]').forEach(btn=>btn.addEventListener('click',()=>{
  const image=btn.querySelector('img');
  modalImg.src=image.src;
  modalImg.alt=image.alt;
  modalTitle.textContent=btn.dataset.photo||image.alt;
  modal.showModal();
}));
document.getElementById('close-dialog').addEventListener('click',()=>modal.close());
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
