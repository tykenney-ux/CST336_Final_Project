const planButtons = document.querySelectorAll('.view-plan-button');
const planDetails = document.querySelector('#plan-details');

const mealPlans = {
  healthy: {
    title: 'Healthy Start',
    meals: ['Oatmeal and fruit', 'Grilled chicken salad', 'Vegetable stir-fry'],
  },
  family: {
    title: 'Family Favorites',
    meals: ['Pancakes', 'Turkey sandwiches', 'Spaghetti with salad'],
  },
  quick: {
    title: 'Quick Meals',
    meals: ['Yogurt and fruit', 'Chicken wraps', 'Tuna pasta'],
  },
};

const showMealPlan = (event) => {
  const selectedPlan = mealPlans[event.currentTarget.dataset.plan];

  planDetails.innerHTML = `
    <h2>${selectedPlan.title}</h2>
    <h3>Meals included:</h3>
    <ul>
      ${selectedPlan.meals
        .map((meal) => `<li>${meal}</li>`)
        .join('')}
    </ul>
  `;

  planDetails.hidden = false;
  planDetails.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
};

planButtons.forEach((button) => {
  button.addEventListener('click', showMealPlan);
});