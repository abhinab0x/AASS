import type { FeedPost } from '@/types/feed';

function hoursAgo(hours: number): string {
  return new Date(
    Date.now() - hours * 60 * 60 * 1000
  ).toISOString();
}

export const mockFeed: FeedPost[] = [
  {
    id: 1,

    author: {
      id: 101,
      username: 'ramesh_farm',
      displayName: 'Ramesh Adhikari',
      avatarUrl: null,
      role: 'farmer',
      location: 'Chitwan, Nepal',
      isVerified: false,
    },

    content:
      'Finally harvesting our organic tomatoes! 🍅🌱\n\n' +
      'Months of hard work are paying off. This season, ' +
      'we focused on compost-based soil management ' +
      'and sustainable farming practices.\n\n' +
      'How is your harvest going this season?',

    category: 'farm_update',
    visibility: 'public',

    media: [],

    engagement: {
      likesCount: 128,
      commentsCount: 24,
      sharesCount: 8,
      isLiked: false,
      isSaved: false,
    },

    createdAt: hoursAgo(2),
    updatedAt: null,
  },

  {
    id: 2,

    author: {
      id: 102,
      username: 'sita_grows',
      displayName: 'Sita Sharma',
      avatarUrl: null,
      role: 'farmer',
      location: 'Pokhara, Nepal',
      isVerified: false,
    },

    content:
      'Namaste everyone! 🙏\n\n' +
      'I am planning to grow cauliflower this winter. ' +
      'What organic fertilizers have worked well ' +
      'for your farms?\n\n' +
      'Would love to hear your experiences.',

    category: 'question',
    visibility: 'public',

    media: [],

    engagement: {
      likesCount: 46,
      commentsCount: 18,
      sharesCount: 3,
      isLiked: false,
      isSaved: false,
    },

    createdAt: hoursAgo(4),
    updatedAt: null,
  },

  {
    id: 3,

    author: {
      id: 103,
      username: 'dr_bikash',
      displayName: 'Dr. Bikash Koirala',
      avatarUrl: null,
      role: 'expert',
      location: 'Kathmandu, Nepal',
      isVerified: true,
    },

    content:
      '🌱 Farming tip of the day\n\n' +
      'Healthy soil is the foundation of productive farming.\n\n' +
      '• Test your soil before applying fertilizers.\n' +
      '• Use well-decomposed organic compost.\n' +
      '• Practice crop rotation where appropriate.\n' +
      '• Monitor soil moisture regularly.\n\n' +
      'Small improvements can make a big difference.',

    category: 'expert_advice',
    visibility: 'public',

    media: [],

    engagement: {
      likesCount: 215,
      commentsCount: 32,
      sharesCount: 41,
      isLiked: false,
      isSaved: false,
    },

    createdAt: hoursAgo(6),
    updatedAt: null,
  },

  {
    id: 4,

    author: {
      id: 104,
      username: 'green_agro',
      displayName: 'Green Agro Supplies',
      avatarUrl: null,
      role: 'supplier',
      location: 'Butwal, Nepal',
      isVerified: false,
    },

    content:
      'Getting ready for the winter growing season? 🌿\n\n' +
      'We are preparing our seasonal collection of ' +
      'vegetable seeds and farming supplies.\n\n' +
      'What crops are you planning to grow next?',

    category: 'market_update',
    visibility: 'public',

    media: [],

    engagement: {
      likesCount: 67,
      commentsCount: 12,
      sharesCount: 5,
      isLiked: false,
      isSaved: false,
    },

    createdAt: hoursAgo(9),
    updatedAt: null,
  },
];