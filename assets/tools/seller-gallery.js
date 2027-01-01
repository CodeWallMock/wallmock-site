const group = document.querySelector(".pick");
const buttons = [...group.querySelectorAll("button")];
const images = [...document.querySelectorAll("#examples img")];
const subjects = ["horse","wildflowers","desert"];
const walls = ["olive","white","blue"];
const labels = ["yeşil","beyaz","mavi"];
buttons.forEach((button,i) => button.addEventListener("click", () => {
  buttons.forEach(b => b.setAttribute("aria-pressed",String(b === button)));
  images.forEach((img,j) => {
    img.src = "/assets/p7/grid-"+subjects[i]+"-"+walls[j]+"-960.webp";
    img.alt = button.textContent+" — "+labels[j]+" duvarda";
  });
}));
group.hidden = false;
