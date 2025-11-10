# bangkok-router

My favorite mode of transportation in Bangkok is to take the train as far as it will go, and then order a motorcycle taxi (“GrabBike”) to take me the rest of the way there… traffic and whatnot.

bangkok-router is a personal PWA that optimizes routes in Bangkok using a combination of BTS/MRT/Airport Rail Link trains and GrabBike for first/last mile connectivity.

## Features

- **Multimodal Routing**: Combines Bangkok's rail systems with GrabBike
- **Smart Pricing**: 20฿ flat fare toggle + distance-based GrabBike pricing
- **Mobile-Optimized**: PWA with offline capabilities
- **Interactive Maps**: Google Maps integration with real-time data
- **Smart Location Search**: Google Places API integration with Bangkok-specific fallbacks
- **Personal Features**: Save routes, track usage, set preferences
- **Route Comparison**: 6 different optimization modes (time, cost, comfort, reliability, eco-friendly, overview)

## Quick start

### Prerequisites
- Node.js 18+
- Google Maps API key with these APIs enabled:
  - Maps JavaScript API
  - Directions API
  - Distance Matrix API
  - Places API (Text Search)
  - Geocoding API

### Setup Instructions

1. **Clone and install dependencies**
   ```bash
   git clone <repository-url>
   cd bangkok-router
   # frontend dependencies
   cd frontend && npm install
   # backend dependencies
   cd ../backend && npm install
   ```

2. **Configure environment**
   ```bash
   # make .env and add API key
   GOOGLE_MAPS_API_KEY=your_api_key_here >> .env
   ```

3. **Initialize database**
   ```bash
   cd backend && npm run init-db
   ```

4. **Start development servers**

   ```bash
   # terminal 1: start frontend (port 3000)
   cd frontend && npm run dev

   # terminal 2: start backend (port 3001)
   cd backend && npm run dev
   ```
By default:
   - frontend: http://localhost:3000
   - backend API: http://localhost:3001

## Development

### Project structure
```
bangkok-router/
├── frontend/          # React PWA application
├── backend/           # Node.js API server
└── package.json      # Root project configuration
```

### Environment variables
Key environment variables (see `.env.example`):
- `GOOGLE_MAPS_API_KEY` - Your Google Maps API key (required)
- `PORT` - Backend server port (default: 3001)
- `DATABASE_PATH` - SQLite database file path

## Features and roadmap

### Implemented
- Bangkok transit data (for now BTS/MRT/ARL stations and fares)
- Route comparison
- Google Maps integration and visualization, location search with Google Places API integration
- Responsive UI + PWA offline capabilities for saved routes
- User preferences system (fare policy, walking distance)

### Planned
- Route planning algorithm implementation
- Multimodal route optimization
- Live GrabBike price sourcing / calculations
- Real-time transit updates
- Tests...

## Using bangkok-router

### Location search
- Type any location in Bangkok (e.g., "siam", "chatuchak", "airport")
- Get suggestions from Google Places API or local Bangkok database
- Includes major stations, malls, attractions, and landmarks

### Route planning
1. Enter your starting location and destination
2. Choose optimization preference:
   - **Fastest**: Minimize total travel time
   - **Cheapest**: Minimize total cost
   - **Balanced**: Optimize time vs cost
   - **Comfort**: Prefer less crowded routes
   - **Reliability**: Prefer punctual transit
   - **Eco-friendly**: Minimize carbon footprint
3. Toggle 20฿ flat fare policy if desired
4. Set maximum walking distance (100m - 2km)

### Route comparison
- View up to 3 different route options simultaneously
- Compare by time, cost, comfort, reliability, and environmental impact
- Visual scoring system highlights the best option for each criteria
- Detailed breakdown of each route segment

### Customization
- Set maximum walking distance (default: 800m)
- Enable/disable 20฿ flat fare policy
- Save frequently used routes for offline access
- PWA installation for native app experience

## About the architecture

### Frontend
- **React 18** with TS
- **Vite**
- **Tailwind CSS**
- **PWA** with service workers for offline capability
- **Google Maps API** for map visualization
- **React Context** for state management

### Backend
- **Node.js + Express** with TS
- **SQLite** database for local data storage
- **Google Maps APIs** (Directions, Places, Distance Matrix)
- **Caching service** for API response optimization

### Integrations
- **Google Places API**: Location search and autocomplete
- **Google Directions API**: Route calculation and optimization
- **Google Distance Matrix API**: Multi-point distance calculations
- **Bangkok Transit Data**: Local BTS/MRT/ARL station and fare data
