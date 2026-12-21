/**
 * UI preference option lists (not hardcoded demand or user state).
 */
export const cuisineOptions = [
  'North Indian',
  'South Indian',
  'Chinese',
  'Italian',
  'Mexican',
  'Thai',
  'Japanese',
  'Continental',
  'Biryani',
  'Fast Food',
  'Desserts',
  'Beverages',
  'Healthy',
  'Street Food',
] as const;

export const spiceLevelOptions = ['Mild', 'Medium', 'Hot', 'Extra Hot'] as const;

export const dietaryOptions = ['Vegetarian', 'Vegan', 'Halal', 'Jain', 'Gluten-Free', 'Keto', 'None'] as const;
