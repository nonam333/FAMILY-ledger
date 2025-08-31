from flask import Flask, request, jsonify, send_from_directory
import os
import json
from datetime import datetime
import uuid

app = Flask(__name__)

# Replit DB simulation using local JSON files
DATA_DIR = 'data'
EXPENSES_FILE = os.path.join(DATA_DIR, 'expenses.json')
LEDGER_FILE = os.path.join(DATA_DIR, 'ledger.json')

# Ensure data directory exists
os.makedirs(DATA_DIR, exist_ok=True)

def load_json_file(filepath, default_value=None):
    """Load data from JSON file, create if doesn't exist"""
    if default_value is None:
        default_value = []
    
    try:
        if os.path.exists(filepath):
            with open(filepath, 'r', encoding='utf-8') as f:
                return json.load(f)
        else:
            # Create file with default value
            save_json_file(filepath, default_value)
            return default_value
    except (json.JSONDecodeError, IOError) as e:
        print(f"Error loading {filepath}: {e}")
        return default_value

def save_json_file(filepath, data):
    """Save data to JSON file"""
    try:
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except IOError as e:
        print(f"Error saving {filepath}: {e}")
        return False

def validate_expense(expense_data):
    """Validate expense data"""
    required_fields = ['name', 'amount', 'date', 'category', 'paidBy']
    
    for field in required_fields:
        if field not in expense_data or not expense_data[field]:
            return False, f"Missing required field: {field}"
    
    try:
        amount = float(expense_data['amount'])
        if amount <= 0:
            return False, "Amount must be greater than 0"
    except (ValueError, TypeError):
        return False, "Invalid amount format"
    
    # Validate date format
    try:
        datetime.strptime(expense_data['date'], '%Y-%m-%d')
    except ValueError:
        return False, "Invalid date format. Use YYYY-MM-DD"
    
    return True, None

def validate_ledger_entry(ledger_data):
    """Validate ledger entry data"""
    required_fields = ['fromPerson', 'toPerson', 'amount', 'date']
    
    for field in required_fields:
        if field not in ledger_data or not ledger_data[field]:
            return False, f"Missing required field: {field}"
    
    try:
        amount = float(ledger_data['amount'])
        if amount <= 0:
            return False, "Amount must be greater than 0"
    except (ValueError, TypeError):
        return False, "Invalid amount format"
    
    # Validate that from and to persons are different
    if ledger_data['fromPerson'].lower().strip() == ledger_data['toPerson'].lower().strip():
        return False, "From person and to person cannot be the same"
    
    # Validate date format
    try:
        datetime.strptime(ledger_data['date'], '%Y-%m-%d')
    except ValueError:
        return False, "Invalid date format. Use YYYY-MM-DD"
    
    return True, None

# Serve static files
@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory('.', filename)

# API Routes for Expenses
@app.route('/api/expenses', methods=['GET'])
def get_expenses():
    """Get all expenses"""
    try:
        expenses = load_json_file(EXPENSES_FILE, [])
        return jsonify(expenses), 200
    except Exception as e:
        print(f"Error getting expenses: {e}")
        return jsonify({'error': 'Failed to retrieve expenses'}), 500

@app.route('/api/expenses', methods=['POST'])
def add_expense():
    """Add a new expense"""
    try:
        expense_data = request.get_json()
        
        if not expense_data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate expense data
        is_valid, error_message = validate_expense(expense_data)
        if not is_valid:
            return jsonify({'error': error_message}), 400
        
        # Load existing expenses
        expenses = load_json_file(EXPENSES_FILE, [])
        
        # Add metadata
        expense_data['id'] = expense_data.get('id', str(uuid.uuid4()))
        expense_data['timestamp'] = datetime.now().isoformat()
        expense_data['amount'] = float(expense_data['amount'])
        
        # Add to list
        expenses.append(expense_data)
        
        # Save to file
        if save_json_file(EXPENSES_FILE, expenses):
            return jsonify(expense_data), 201
        else:
            return jsonify({'error': 'Failed to save expense'}), 500
            
    except Exception as e:
        print(f"Error adding expense: {e}")
        return jsonify({'error': 'Failed to add expense'}), 500

@app.route('/api/expenses/<expense_id>', methods=['DELETE'])
def delete_expense(expense_id):
    """Delete an expense"""
    try:
        expenses = load_json_file(EXPENSES_FILE, [])
        
        # Find and remove expense
        expenses = [exp for exp in expenses if exp.get('id') != expense_id]
        
        # Save updated list
        if save_json_file(EXPENSES_FILE, expenses):
            return jsonify({'message': 'Expense deleted successfully'}), 200
        else:
            return jsonify({'error': 'Failed to delete expense'}), 500
            
    except Exception as e:
        print(f"Error deleting expense: {e}")
        return jsonify({'error': 'Failed to delete expense'}), 500

# API Routes for Ledger
@app.route('/api/ledger', methods=['GET'])
def get_ledger():
    """Get all ledger entries"""
    try:
        ledger = load_json_file(LEDGER_FILE, [])
        return jsonify(ledger), 200
    except Exception as e:
        print(f"Error getting ledger: {e}")
        return jsonify({'error': 'Failed to retrieve ledger entries'}), 500

@app.route('/api/ledger', methods=['POST'])
def add_ledger_entry():
    """Add a new ledger entry"""
    try:
        ledger_data = request.get_json()
        
        if not ledger_data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate ledger data
        is_valid, error_message = validate_ledger_entry(ledger_data)
        if not is_valid:
            return jsonify({'error': error_message}), 400
        
        # Load existing ledger entries
        ledger = load_json_file(LEDGER_FILE, [])
        
        # Add metadata
        ledger_data['id'] = ledger_data.get('id', str(uuid.uuid4()))
        ledger_data['timestamp'] = datetime.now().isoformat()
        ledger_data['amount'] = float(ledger_data['amount'])
        
        # Add to list
        ledger.append(ledger_data)
        
        # Save to file
        if save_json_file(LEDGER_FILE, ledger):
            return jsonify(ledger_data), 201
        else:
            return jsonify({'error': 'Failed to save ledger entry'}), 500
            
    except Exception as e:
        print(f"Error adding ledger entry: {e}")
        return jsonify({'error': 'Failed to add ledger entry'}), 500

@app.route('/api/ledger/<entry_id>', methods=['DELETE'])
def delete_ledger_entry(entry_id):
    """Delete a ledger entry"""
    try:
        ledger = load_json_file(LEDGER_FILE, [])
        
        # Find and remove entry
        ledger = [entry for entry in ledger if entry.get('id') != entry_id]
        
        # Save updated list
        if save_json_file(LEDGER_FILE, ledger):
            return jsonify({'message': 'Ledger entry deleted successfully'}), 200
        else:
            return jsonify({'error': 'Failed to delete ledger entry'}), 500
            
    except Exception as e:
        print(f"Error deleting ledger entry: {e}")
        return jsonify({'error': 'Failed to delete ledger entry'}), 500

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'version': '1.0.0'
    }), 200

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(405)
def method_not_allowed(error):
    return jsonify({'error': 'Method not allowed'}), 405

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("Starting Family Expense Tracker server...")
    print("Visit http://localhost:5000 to access the application")
    
    # Run on port 5000 for frontend visibility
    app.run(host='0.0.0.0', port=5000, debug=True)
