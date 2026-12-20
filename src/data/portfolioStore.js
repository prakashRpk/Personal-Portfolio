const DATA_KEY = 'owner_portfolio_data_v1';
const AUTH_KEY = 'owner_portfolio_auth_v1';

// Single-owner credentials (replace with backend API auth when connecting Express/JWT)
export const OWNER_CREDENTIALS = {
  username: 'kierr1',
  passcode: 'admin123',
};

export const DEFAULT_PROFILE = {
  name: 'Kierra Dokidis',
  username: 'kierr1',
  role: 'UI/UX Designer',
  bio: "Remember, you're the artist, not the canvas.",
  bannerUrl: '',
  avatarUrl:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
  followers: '14.7M',
  following: '10.5K',
};

export const DEFAULT_HIGHLIGHTS = [
  {
    id: 'h1',
    emoji: '☀️',
    label: 'Summer',
    img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=300&auto=format&fit=crop&q=80',
  },
  {
    id: 'h2',
    emoji: '🎞️',
    label: 'Film',
    img: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=300&auto=format&fit=crop&q=80',
  },
  {
    id: 'h3',
    emoji: '✈️',
    label: 'Travel',
    img: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=300&auto=format&fit=crop&q=80',
  },
  {
    id: 'h4',
    emoji: '💼',
    label: 'Work',
    img: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=300&auto=format&fit=crop&q=80',
  },
  {
    id: 'h5',
    emoji: '🙋‍♀️',
    label: 'Me',
    img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
  },
];

export const DEFAULT_POSTS = [
  {
    id: 1,
    tab: 'posts',
    caption: 'Minimal workspace corner',
    img: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 2,
    tab: 'posts',
    caption: 'Glass architecture study',
    img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 3,
    tab: 'posts',
    caption: 'City crosswalks',
    img: 'https://images.unsplash.com/photo-1517732306149-e8f829eb588a?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 4,
    tab: 'posts',
    caption: 'Studio desk setup',
    img: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 5,
    tab: 'posts',
    caption: 'Interior light & marble',
    img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 6,
    tab: 'posts',
    caption: 'Weekend companion',
    img: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 7,
    tab: 'posts',
    caption: 'Morning bowl',
    img: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 8,
    tab: 'posts',
    caption: 'Creative office',
    img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 9,
    tab: 'reels',
    mediaType: 'video',
    caption: 'Motion reel',
    img: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  },
  {
    id: 10,
    tab: 'reels',
    mediaType: 'video',
    caption: 'Design prototype',
    img: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  },
  {
    id: 11,
    tab: 'saved',
    caption: 'Dark UI inspiration',
    img: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 12,
    tab: 'saved',
    caption: 'Code & system notes',
    img: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80',
  },
];

export function loadPortfolioData() {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    profile: DEFAULT_PROFILE,
    highlights: DEFAULT_HIGHLIGHTS,
    posts: DEFAULT_POSTS,
  };
}

export function savePortfolioData(data) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function isOwnerLoggedIn() {
  try {
    return localStorage.getItem(AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setOwnerLoggedIn(value) {
  try {
    if (value) localStorage.setItem(AUTH_KEY, 'true');
    else localStorage.removeItem(AUTH_KEY);
  } catch {
    // ignore
  }
}
