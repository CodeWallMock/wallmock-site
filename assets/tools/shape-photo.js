const photos = [
  [1/3,"shape-tall-1x3","1:3 tall print"], [2/3,"shape-tall-2x3","2:3 portrait print"], [3/4,"shape-tall-3x4","3:4 portrait print"],
  [4/5,"shape-tall-4x5","4:5 portrait print"], [1,"shape-tall-1x1","Square print"], [3/2,"depth-angled-150","Landscape canvas"],
  [2,"shape-wide-2x1","2:1 wide print"], [3,"shape-wide-3x1","3:1 panorama"]
];
const drawing = document.getElementById("ar-draw"), error = document.getElementById("ar-err");
const box = document.getElementById("sp-example"), img = document.getElementById("sp-photo");
function show() {
  box.hidden = !error.hidden;
  if (box.hidden) return;
  const r = drawing.querySelector("rect"), w = Number(r?.getAttribute("width")), h = Number(r?.getAttribute("height"));
  if (!(w > 0 && h > 0)) return;
  const distance = p=>Math.abs(Math.log(p[0]*h/w));
  const near = photos.reduce((best,p)=>distance(p)<distance(best)?p:best);
  document.getElementById("sp-words").textContent = (distance(near) < .002 && near[0]!==1.5 ? "Example in this shape" : "Closest example in our set") + " · " + near[2] + ".";
  document.getElementById("sp-scale").textContent = distance(near) < .002 && near[0] === 2/3 ?
    "A 24 × 36 print has the same proportions as a 12 × 18. The larger one takes up four times the wall area. This example shows shape only." :
    "This example shows proportions only. Check the outside frame dimensions against the space on your wall.";
  if (img.dataset.photo === near[1]) return;
  img.dataset.photo = near[1];
  img.srcset = [640,960].map(n=>"/assets/p7/"+near[1]+"-"+n+".webp "+n+"w").join(", ");
  img.src = "/assets/p7/"+near[1]+"-640.webp";
  img.alt = near[2]+" displayed on a wall";
}
const observer = new MutationObserver(show);
observer.observe(drawing,{childList:true});
observer.observe(error,{attributes:true,attributeFilter:["hidden"]});
show();
