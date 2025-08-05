# SustainaBuddy - Eco-Habit Tracking App

## Project Overview

SustainaBuddy is a mobile-first web application designed to help users build and maintain eco-friendly habits through gamification, verified check-ins, and positive reinforcement. The app focuses on creating sustainable behavior change through streaks, rewards, reflections, and optional photo verification.

## Core Motivation & Purpose

The application addresses the challenge of maintaining consistent eco-friendly behaviors by:

- Making habit tracking engaging through gamification (eco points, streaks)
- Providing immediate positive feedback for completed habits
- Encouraging reflection and mindfulness about environmental impact
- Building community through optional photo sharing of eco-habits
- Creating accountability through streak tracking and milestone rewards

<h2>Some Screenshots (UI View)</h2>

<div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: center;">

  <img src="./src/assets/image2.png" alt="Preview" width="200" />
  <img src="./src/assets/image3.png" alt="Preview" width="200" />
  <img src="./src/assets/image4.png" alt="Preview" width="200" />
  <img src="./src/assets/image5.png" alt="Preview" width="200" />
  <img src="./src/assets/image6.png" alt="Preview" width="200" />
  <img src="./src/assets/image7.png" alt="Preview" width="200" />
  <img src="./src/assets/image8.png" alt="Preview" width="200" />
  <img src="./src/assets/image9.png" alt="Preview" width="200" />

</div>

## Architecture Overview

### Frontend (React + TypeScript + Tailwind CSS)

- **Framework**: React 18 with TypeScript for type safety
- **Styling**: Tailwind CSS with custom design system using HSL color tokens
- **UI Components**: shadcn/ui component library with custom eco-themed variants
- **State Management**: React hooks (useState, useEffect) for local state
- **Routing**: React Router DOM for navigation
- **Animations**: Custom CSS animations with Tailwind classes for celebrations

### Backend Integration Ready

- **Database**: Supabase integration configured for user data, habits, and progress
- **Authentication**: Ready for Supabase Auth implementation
- **API Structure**: Designed to work with RESTful APIs for habit management

## Component Architecture

### Core Components

#### 1. HabitCard (`src/components/HabitCard.tsx`)

**Purpose**: Individual habit tracking with completion and photo verification
**Features**:

- Habit name and description display
- Completion checkbox with immediate feedback
- Optional photo upload for bonus points
- Visual state changes on completion
- Integration with point system

**Props Interface**:

```typescript
interface HabitCardProps {
  id: string;
  name: string;
  description: string;
  isCompleted: boolean;
  onComplete: (habitId: string, withPhoto?: boolean) => void;
  onPhotoUpload: (habitId: string, photo: File) => void;
}
```

#### 2. StreakTracker (`src/components/StreakTracker.tsx`)

**Purpose**: Visual representation of daily habit completion streaks
**Features**:

- Calendar-style day indicators
- Current streak length display
- Milestone celebration (3-day, 7-day streaks)
- Visual highlighting of completed vs. missed days

**Data Structure**:

```typescript
interface StreakDay {
  date: string;
  completed: boolean;
  isToday?: boolean;
}
```

#### 3. EcoPointsDisplay (`src/components/EcoPointsDisplay.tsx`)

**Purpose**: Dynamic point tracking with animated rewards
**Features**:

- Current total points display
- Animated point earning feedback
- Visual point increment animations
- Progress indicators

#### 4. ReflectionModal (`src/components/ReflectionModal.tsx`)

**Purpose**: Post-habit completion reflection prompts
**Features**:

- Random reflection question selection from predefined pool
- Optional text input for user thoughts
- Bonus point reward (+2 points) for reflection submission
- Non-intrusive modal design

**Question Pool Examples**:

- "What made this habit easy to complete today?"
- "How did completing this habit make you feel?"
- "What environmental impact do you think this habit had?"

#### 5. CelebrationOverlay (`src/components/CelebrationOverlay.tsx`)

**Purpose**: Animated celebration feedback for habit completion
**Features**:

- Confetti particle animations
- Dynamic celebration messages
- Sparkle effects with color variety
- Timed auto-dismissal

### Design System

#### Color Palette (HSL-based)

Located in `src/index.css` with semantic tokens:

- **Primary**: Main brand green for eco-theme
- **Success**: Bright green for completed habits
- **Bonus**: Golden yellow for photo bonuses and streaks
- **Celebration**: Vibrant colors for achievements
- **Gradients**: Nature-inspired gradient combinations

#### Animation System

Custom animations in `tailwind.config.ts`:

- `animate-confetti`: Falling confetti particles
- `animate-bounce-in`: Celebration message entrance
- `animate-pulse-glow`: Sparkle effects
- `animate-points-earned`: Point increment animations

## API Integration Strategy

### Required Backend Endpoints

#### Habit Management

```typescript
// Get user's habits for today
GET /api/habits/today
Response: {
  habits: Array<{
    id: string;
    name: string;
    description: string;
    isCompleted: boolean;
    completedAt?: string;
    photoUrl?: string;
  }>
}

// Complete a habit
POST /api/habits/{habitId}/complete
Body: {
  withPhoto?: boolean;
  photoData?: string; // base64 or file upload
  reflection?: string;
}
Response: {
  success: boolean;
  pointsEarned: number;
  totalPoints: number;
  streakUpdated: boolean;
  newStreakLength: number;
  milestoneReached?: string;
}
```

#### User Progress

```typescript
// Get user statistics
GET / api / user / stats;
Response: {
  totalEcoPoints: number;
  currentStreak: number;
  longestStreak: number;
  habitsCompletedToday: number;
  streakHistory: Array<{
    date: string;
    completed: boolean;
  }>;
}
```

#### Photo Management

```typescript
// Upload habit photo
POST /api/photos/upload
Body: FormData with image file
Response: {
  photoUrl: string;
  pointsAwarded: number;
}
```

### Database Schema Recommendations

#### Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  display_name VARCHAR(100),
  total_eco_points INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Habits Table

```sql
CREATE TABLE habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(50),
  base_points INTEGER DEFAULT 10,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### User Habit Completions

```sql
CREATE TABLE user_habit_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  habit_id UUID REFERENCES habits(id),
  completed_at TIMESTAMP DEFAULT NOW(),
  points_earned INTEGER,
  photo_url VARCHAR(500),
  reflection_text TEXT,
  has_photo BOOLEAN DEFAULT false
);
```

#### Streak Tracking

```sql
CREATE TABLE user_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  date DATE NOT NULL,
  habits_completed INTEGER DEFAULT 0,
  streak_day INTEGER,
  UNIQUE(user_id, date)
);
```

## State Management Strategy

### Current Implementation (Local State)

The app currently uses React's built-in state management with:

- `useState` for component-level state
- Mock data for development and testing
- Local state for points, streaks, and habit completion

### Recommended Production Implementation

```typescript
// Use React Query for server state management
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

// Example habit completion mutation
const useCompleteHabit = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      habitId: string;
      withPhoto?: boolean;
      reflection?: string;
    }) => api.post(`/habits/${data.habitId}/complete`, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["habits"]);
      queryClient.invalidateQueries(["user-stats"]);
    },
  });
};
```

## 📅 Final Update (August 1, 2025)

Today’s development work by **Lovable** included final integration, polish, and edge function deployments:

### 🔐 Supabase & Edge Functions

- Fixed Supabase function deployment security issues
- Finalized and deployed the following edge functions:
  - `validate-image`: Scores uploaded photos using **Gemini Vision API** (1–10)
  - `analyze-reflection`: Scores reflection text using **Gemini Pro** (1–8)
  - `generate-bonus-habits`: Adds 3 bonus habits when daily habits are complete
  - `complete-habit`: Now handles combined scoring and bonus logic

### 🎨 Frontend Enhancements

- Built **EnhancedCompletionModal**:
  - Combines reflection + image upload into one modal
  - Shows real-time validation feedback from both AI systems
- Updated logic in `Index.tsx`:
  - Bonus habits unlock after finishing daily ones
  - UI displays live scores based on Gemini AI
- Integrated scoring results into the UI using hooks from `useHabits.ts`

### 🧠 Smart Scoring System

| Feature               | Points       |
| --------------------- | ------------ |
| 📸 AI-validated Image | 1–10 pts     |
| 🧘 Reflection Quality | 1–8 pts      |
| 🌟 Bonus Habit        | 15–25 pts    |
| 💯 Total Per Habit    | Up to 43 pts |

### ✅ Final Feature Highlights

- Fully integrated AI-driven habit scoring
- Dynamic bonus habit system
- Real-time feedback UI for motivation and reward
- End-to-end data handling: Supabase + Edge Functions + Gemini AI

---

All core development is now complete and production-ready 🎉

## Development Workflow

### Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Start development server: `npm run dev`
4. Configure Supabase environment variables (if using Supabase backend)

### Environment Setup

1. Create a `.env` file in the root directory
2. Add the following environment variables:

```
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional: AI Features (if using)
VITE_GEMINI_API_KEY=your_gemini_api_key
```

3. Obtain the necessary API keys:
   - For Supabase: Create a project at https://supabase.com
   - For Gemini AI: Get API key from https://makersuite.google.com/app/apikey

Note: The app will work without Gemini API key, but AI-powered features will be disabled.

### File Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui base components
│   ├── HabitCard.tsx   # Individual habit tracking
│   ├── StreakTracker.tsx # Streak visualization
│   ├── EcoPointsDisplay.tsx # Points and rewards
│   ├── ReflectionModal.tsx # Post-completion reflection
│   └── CelebrationOverlay.tsx # Success animations
├── pages/              # Route components
│   └── Index.tsx       # Main habit tracking page
├── hooks/              # Custom React hooks
├── lib/                # Utility functions
├── integrations/       # External service integrations
│   └── supabase/       # Supabase client and types
└── index.css          # Global styles and design tokens
```

### Adding New Features

#### To Add a New Habit Type:

1. Update the habits mock data or API endpoint
2. Optionally customize HabitCard for specific habit types
3. Update point calculation logic if needed

#### To Add New Gamification Elements:

1. Create new celebration animations in CelebrationOverlay
2. Add new milestone types in StreakTracker
3. Update point calculation and rewards system

#### To Integrate with Backend:

1. Replace mock data with API calls using React Query
2. Implement authentication flow with Supabase Auth
3. Add error handling and loading states
4. Set up real-time updates for collaborative features

## Extension Points

### Planned Features

- **Social Features**: Share progress with friends, community challenges
- **Advanced Analytics**: Detailed progress charts, environmental impact calculation
- **Push Notifications**: Habit reminders, streak milestone alerts
- **Offline Support**: PWA functionality for offline habit tracking
- **AI Insights**: Personalized habit recommendations based on completion patterns

### Integration Opportunities

- **Weather API**: Suggest weather-appropriate eco-habits
- **Location Services**: Location-based habit suggestions (e.g., bike-friendly routes)
- **Carbon Footprint APIs**: Calculate and display environmental impact
- **Social Media**: Share achievements and progress

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **UI Library**: shadcn/ui components
- **State Management**: React hooks + React Query (recommended for production)
- **Backend**: Supabase (configured) or custom API
- **Database**: PostgreSQL (via Supabase) or custom database
- **Authentication**: Supabase Auth (ready to implement)
- **File Storage**: Supabase Storage (for habit photos)
- **Deployment**: Vercel, Netlify, or custom hosting

## AI Development Guidelines

When extending this project:

1. **Maintain Design Consistency**: Use the established HSL color tokens and design system
2. **Component Modularity**: Keep components focused and reusable
3. **Type Safety**: Maintain TypeScript interfaces for all data structures
4. **Animation Consistency**: Follow the established animation patterns for user feedback
5. **Mobile-First**: Ensure all new features work well on mobile devices
6. **Accessibility**: Include proper ARIA labels and keyboard navigation
7. **Performance**: Optimize for smooth animations and quick load times

The codebase is structured to be easily understood and extended by AI systems, with clear separation of concerns and comprehensive type definitions.
