const STORAGE_KEY = 'recentSearches';

const form = document.querySelector('#search-form');
const input = document.querySelector('#search-input');
const searchList = document.querySelector('#recent-searches');
const noSearchesMessage = document.querySelector('#no-searches');
const clearButton = document.querySelector('#clear-searches');

let recentSearches = JSON.parse(
  window.localStorage.getItem(STORAGE_KEY) || '[]',
);

const saveSearches = () => {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(recentSearches),
  );
};

const renderSearches = () => {
  searchList.replaceChildren();

  noSearchesMessage.style.display =
    recentSearches.length === 0 ? 'block' : 'none';

  recentSearches.forEach((search) => {
    const listItem = document.createElement('li');
    const searchButton = document.createElement('button');

    listItem.className = 'list-group-item p-0';

    searchButton.textContent = search;
    searchButton.type = 'button';
    searchButton.className = 'btn btn-link w-100 text-start';

    searchButton.addEventListener('click', () => {
      input.value = search;
      form.submit();
    });

    listItem.appendChild(searchButton);
    searchList.appendChild(listItem);
  });
};

const saveRecentSearch = () => {
  const searchTerm = input.value.trim();

  if (!searchTerm) {
    return;
  }

  recentSearches = [
    searchTerm,
    ...recentSearches.filter((search) => search !== searchTerm),
  ].slice(0, 5);

  saveSearches();
};

const clearSearches = () => {
  recentSearches = [];
  saveSearches();
  renderSearches();
};

form.addEventListener('submit', saveRecentSearch);
clearButton.addEventListener('click', clearSearches);

renderSearches();