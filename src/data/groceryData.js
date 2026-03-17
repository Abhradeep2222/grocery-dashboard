export const groceryItems = [
  {
    id: "apples",
    name: "Apples",
    category: "Produce",
    price: 120,
    unit: "1 kg pack",
  },
  {
    id: "bananas",
    name: "Bananas",
    category: "Produce",
    price: 60,
    unit: "1 dozen",
  },
  {
    id: "tomatoes",
    name: "Tomatoes",
    category: "Produce",
    price: 45,
    unit: "1 kg pack",
  },
  {
    id: "milk",
    name: "Milk",
    category: "Dairy",
    price: 32,
    unit: "500 ml",
  },
  {
    id: "paneer",
    name: "Paneer",
    category: "Dairy",
    price: 90,
    unit: "200 g pack",
  },
  {
    id: "bread",
    name: "Bread",
    category: "Bakery",
    price: 40,
    unit: "1 loaf",
  },
  {
    id: "basmati-rice",
    name: "Basmati Rice",
    category: "Pantry",
    price: 140,
    unit: "1 kg bag",
  },
  {
    id: "toor-dal",
    name: "Toor Dal",
    category: "Pantry",
    price: 110,
    unit: "1 kg bag",
  },
  {
    id: "sunflower-oil",
    name: "Sunflower Oil",
    category: "Pantry",
    price: 165,
    unit: "1 litre bottle",
  },
  {
    id: "orange-juice",
    name: "Orange Juice",
    category: "Beverages",
    price: 85,
    unit: "1 litre carton",
  },
  {
    id: "tea-bags",
    name: "Tea Bags",
    category: "Beverages",
    price: 95,
    unit: "25 bags",
  },
  {
    id: "chips",
    name: "Potato Chips",
    category: "Snacks",
    price: 35,
    unit: "1 family pack",
  },
];

export const discountRules = [
  { threshold: 500, percent: 5 },
  { threshold: 900, percent: 10 },
  { threshold: 1400, percent: 15 },
];

export const couponCodes = {
  FRESH5: {
    code: "FRESH5",
    percent: 5,
    minTotal: 300,
    description: "5% off on orders above INR 300",
  },
  SAVE10: {
    code: "SAVE10",
    percent: 10,
    minTotal: 700,
    description: "10% off on orders above INR 700",
  },
  MEGA15: {
    code: "MEGA15",
    percent: 15,
    minTotal: 1200,
    description: "15% off on orders above INR 1200",
  },
};
