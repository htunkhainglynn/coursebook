export function preferences(el,{settings,save}) {
  el.innerHTML=`<form class="study-preferences">
    <label>Daily goal <span><input name="daily" type="number" min="1" max="1440" required> min</span></label>
    <label>Weekly goal <span><input name="weekly" type="number" min="1" max="10080" required> min</span></label>
    <label>Bit <select name="bit"><option value="full">Animated</option><option value="off">Still</option><option value="hidden">Hidden</option></select></label>
    <div class="pref-save"><button class="action">Save changes</button><span role="status"></span></div>
  </form>`;
  const form=el.querySelector('form');
  const field=name=>form.elements.namedItem(name);
  field('daily').value=settings.daily;
  field('weekly').value=settings.weekly;
  field('bit').value=!settings.showBit?'hidden':settings.motion==='full'&&settings.flight!==false?'full':'off';
  const status=form.querySelector('[role=status]');
  form.oninput=()=>{status.textContent=''};
  form.onsubmit=event=>{
    event.preventDefault();
    const mode=field('bit').value;
    try {
      save({daily:field('daily').valueAsNumber,weekly:field('weekly').valueAsNumber,
        showBit:mode!=='hidden',motion:mode,flight:mode==='full'});
      status.textContent='Saved in this browser';
    } catch(error){status.textContent=error.message}
  };
}
