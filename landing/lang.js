(function(){var saved=localStorage.getItem('katori-lang');var l=saved||((navigator.language||'').startsWith('hi')?'hi':'en');set(l);
function set(x){document.documentElement.lang=x;localStorage.setItem('katori-lang',x);document.querySelectorAll('.lang button').forEach(function(b){b.classList.toggle('on',b.dataset.set===x)})}
document.addEventListener('click',function(e){var b=e.target.closest('[data-set]');if(b)set(b.dataset.set)})})();
