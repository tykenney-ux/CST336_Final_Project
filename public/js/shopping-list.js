const STORAGE_KEY = "shoppingItems";
const exportButton = document.querySelector("#export-list");
const form = document.querySelector("#shopping-form");
const input = document.querySelector("#item-input");
const list = document.querySelector("#shopping-items");
const emptyMessage = document.querySelector("#empty-message");

let shoppingItems = JSON.parse(
  window.localStorage.getItem(STORAGE_KEY) || "[]",
);

const saveItems = () => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shoppingItems));
};

const removeShoppingItem = (index) => {
  shoppingItems.splice(index, 1);
  saveItems();
  renderItems();
};

const createListItem = (item, index) => {
  const listItem = document.createElement("li");
  const itemText = document.createElement("span");
  const removeButton = document.createElement("button");

  itemText.textContent = item;
  removeButton.textContent = "Remove";
  removeButton.className = "delete-item";
  removeButton.type = "button";

  removeButton.addEventListener("click", () => {
    removeShoppingItem(index);
  });

  listItem.append(itemText, removeButton);

  return listItem;
};

const renderItems = () => {
  list.replaceChildren();

  emptyMessage.style.display = shoppingItems.length === 0 ? "block" : "none";

  const itemsFragment = document.createDocumentFragment();

  shoppingItems.forEach((item, index) => {
    itemsFragment.appendChild(createListItem(item, index));
  });

  list.appendChild(itemsFragment);
};

const addShoppingItem = (event) => {
  event.preventDefault();

  const itemName = input.value.trim();

  if (!itemName) {
    return;
  }

  shoppingItems.push(itemName);
  saveItems();
  renderItems();

  input.value = "";
  input.focus();
};

const exportShoppingList = () => {
  if (shoppingItems.length === 0) {
    alert("Your shopping list is empty.");
    return;
  }

  const fileContent = shoppingItems.join("\n");
  const file = new Blob([fileContent], {
    type: "text/plain",
  });

  const downloadUrl = URL.createObjectURL(file);
  const downloadLink = document.createElement("a");

  downloadLink.href = downloadUrl;
  downloadLink.download = "shopping-list.txt";
  downloadLink.click();

  URL.revokeObjectURL(downloadUrl);
};

const clearButton = document.querySelector('#clear-list');

const clearShoppingList = () => {
  if (shoppingItems.length === 0) {
    return;
  }

  const confirmed = window.confirm(
    'Are you sure you want to clear your shopping list?',
  );

  if (!confirmed) {
    return;
  }

  shoppingItems = [];
  saveItems();
  renderItems();
};

clearButton.addEventListener('click', clearShoppingList);

exportButton.addEventListener("click", exportShoppingList);

form.addEventListener("submit", addShoppingItem);

renderItems();
