const form = document.querySelector("#shopping-form");
const input = document.querySelector("#item-input");
const list = document.querySelector("#shopping-items");
const emptyMessage = document.querySelector("#empty-message");
const listItem = document.querySelector(".delete-item");

form.addEventListener("submit", addShoppingItem);

function addShoppingItem(event) {
  event.preventDefault();

  const itemName = input.value.trim();

  if (itemName === "") {
    return;
  }

  const listItem = document.createElement("li");

  listItem.innerHTML = `
        <span>${itemName}</span>
        <button type="button" class="delete-item">Remove</button>
    `;

  list.appendChild(listItem);

  input.value = "";
  emptyMessage.style.display = "none";

  listItem
    .querySelector(".delete-item")
    .addEventListener("click", removeShoppingItem);
}

function removeShoppingItem(e) {
  const item = e.currentTarget.closest("li");
  item.remove();

  if (list.children.length === 0) {
    emptyMessage.style.display = "none";
  }
}
