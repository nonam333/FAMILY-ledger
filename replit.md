# Family Expense Tracker

## Overview

A comprehensive web-based family expense tracking application that allows users to manage household expenses, track spending patterns, and maintain financial records. The system provides expense entry, ledger management, reporting with charts, and balance tracking across family members. Built as a full-stack application with a responsive web interface and RESTful backend API.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Technology Stack**: Vanilla JavaScript, HTML5, CSS3
- **UI Framework**: Custom CSS with responsive design and gradient styling
- **Chart Library**: Chart.js for data visualization
- **Icon Library**: Font Awesome for UI icons
- **Architecture Pattern**: Single Page Application (SPA) with tab-based navigation

### Backend Architecture
- **Framework**: Flask (Python) for RESTful API
- **Architecture Pattern**: Lightweight microservice design
- **Data Storage**: File-based JSON storage system simulating database operations
- **API Design**: RESTful endpoints for CRUD operations on expenses and ledger entries
- **Validation**: Server-side data validation for expense entries

### Data Storage Solution
- **Primary Storage**: Local JSON files in structured data directory
- **File Organization**: Separate files for expenses (`expenses.json`) and ledger (`ledger.json`)
- **Data Persistence**: File-based storage with automatic directory creation
- **Backup Strategy**: JSON format allows easy backup and migration

### Application Features
- **Expense Management**: Add, view, and categorize family expenses
- **Ledger System**: Track financial transactions and balances
- **Reporting Dashboard**: Visual charts and analytics for spending patterns
- **Balance Tracking**: Monitor individual family member contributions and expenses
- **Responsive Design**: Mobile-friendly interface with gradient styling

### Error Handling and User Experience
- **Loading States**: Spinner indicators during data operations
- **Error Management**: Try-catch blocks with user-friendly error messages
- **Data Validation**: Both client-side and server-side validation
- **Default Values**: Automatic date setting and form initialization

## External Dependencies

### Frontend Libraries
- **Chart.js**: Data visualization and chart rendering
- **Font Awesome**: Icon library for enhanced UI elements

### Backend Dependencies
- **Flask**: Python web framework for API development
- **Built-in Libraries**: 
  - `json` for data serialization
  - `datetime` for timestamp management
  - `uuid` for unique identifier generation
  - `os` for file system operations

### Development Environment
- **Static File Serving**: Flask serves frontend assets
- **CORS Handling**: Same-origin API requests
- **File System**: Local storage for development and testing

### No External Database
- Application uses file-based storage instead of traditional database
- JSON files act as lightweight database replacement
- Suitable for small to medium-scale family expense tracking