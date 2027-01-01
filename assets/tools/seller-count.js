const get = (id) => document.getElementById(id);
const designs = get("pc-designs"), rooms = get("pc-rooms"), photos = get("pc-answer"), detail = get("pc-detail");
const tr = document.documentElement.lang === "tr";
const number = new Intl.NumberFormat(tr ? "tr-TR" : "en-US");
function update() {
  const a = designs.valueAsNumber, b = rooms.valueAsNumber;
  for (const field of [designs, rooms]) {
    if (field.validity.valid) field.removeAttribute("aria-invalid");
    else field.setAttribute("aria-invalid","true");
  }
  if (![designs, rooms].every(f => f.validity.valid && Number.isSafeInteger(f.valueAsNumber) && f.valueAsNumber >= 1)) {
    photos.textContent = tr ? "Sayıları kontrol edin" : "Check both numbers";
    detail.textContent = tr ? "1–10.000 tasarım ve 1–20 oda için tam sayı girin." : "Use whole numbers from 1 to 10,000 designs and 1 to 20 rooms.";
    return;
  }
  const total = a*b;
  photos.textContent = number.format(total) + (tr ? " görsel" : total === 1 ? " mockup photo" : " mockup photos");
  const line = (name, size) => {
    const jobs = Math.ceil(a / size);
    const quantity = number.format(jobs);
    const unit = name === "Lite" ? jobs === 1 ? "batch" : "batches" : jobs === 1 ? "queue" : "queues";
    return tr ? name+" için "+quantity+" grup" : quantity+" "+unit+" on "+name;
  };
  const fits = [["Lite",12,200],["Pro",25,2000],["Studio",100,10000]].filter(p => total <= p[2]);
  detail.textContent = fits.length ? fits.map(p=>line(...p)).join(" · ")+". " : tr ? "Bu sayı Studio planındaki aylık 10.000 görsel sınırını aşıyor. Koleksiyonu birkaç aya bölün." : "Above Studio’s 10,000 photos a month. Split the collection across months.";
}
designs.addEventListener("input",update);
rooms.addEventListener("input",update);
update();
