(()=>{
const input=document.getElementById('find-board');
const cards=[...document.querySelectorAll('.mx-grid a')];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
input.addEventListener('input',()=>{
const query=normalize(input.value.trim());
cards.forEach(card=>card.hidden=!normalize(card.textContent).includes(query));
document.querySelectorAll('.mx-grid').forEach(group=>{
const empty=[...group.children].every(card=>card.hidden);
group.hidden=empty;group.previousElementSibling.hidden=empty;
});
document.getElementById('no-boards').hidden=cards.some(card=>!card.hidden);
});
})();
