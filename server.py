from flask import Flask, request, jsonify, send_from_directory
import os
import json
from datetime import datetime
import uuid
from models import db, Expense, LedgerEntry, PocketMoney

app = Flask(__name__)

# Database configuration
app.secret_key = os.environ.get("FLASK_SECRET_KEY") or "a secret key"
basedir = os.path.abspath(os.path.dirname(__file__))
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///" + os.path.join(basedir, "data", "data.db")
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Initialize database
db.init_app(app)

# Legacy JSON file paths for migration
DATA_DIR = 'data'
EXPENSES_FILE = os.path.join(DATA_DIR, 'expenses.json')
LEDGER_FILE = os.path.join(DATA_DIR, 'ledger.json')
POCKET_MONEY_FILE = os.path.join(DATA_DIR, 'pocket_money.json')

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

def validate_pocket_money(pocket_data):
    """Validate pocket money data"""
    required_fields = ['personName', 'amount', 'date', 'givenBy']
    
    for field in required_fields:
        if field not in pocket_data or not pocket_data[field]:
            return False, f"Missing required field: {field}"
    
    try:
        amount = float(pocket_data['amount'])
        if amount <= 0:
            return False, "Amount must be greater than 0"
    except (ValueError, TypeError):
        return False, "Invalid amount format"
    
    # Validate date format
    try:
        datetime.strptime(pocket_data['date'], '%Y-%m-%d')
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
        expenses = Expense.query.all()
        return jsonify([expense.to_dict() for expense in expenses]), 200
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
        
        # Create new expense
        expense = Expense(
            id=expense_data.get('id', str(uuid.uuid4())),
            name=expense_data['name'],
            amount=float(expense_data['amount']),
            date=datetime.strptime(expense_data['date'], '%Y-%m-%d').date(),
            category=expense_data['category'],
            paid_by=expense_data['paidBy']
        )
        
        db.session.add(expense)
        db.session.commit()
        
        return jsonify(expense.to_dict()), 201
            
    except Exception as e:
        print(f"Error adding expense: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to add expense'}), 500

@app.route('/api/expenses/<expense_id>', methods=['DELETE'])
def delete_expense(expense_id):
    """Delete an expense"""
    try:
        expense = Expense.query.get_or_404(expense_id)
        db.session.delete(expense)
        db.session.commit()
        
        return jsonify({'message': 'Expense deleted successfully'}), 200
            
    except Exception as e:
        print(f"Error deleting expense: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to delete expense'}), 500

# API Routes for Ledger
@app.route('/api/ledger', methods=['GET'])
def get_ledger():
    """Get all ledger entries"""
    try:
        ledger_entries = LedgerEntry.query.all()
        return jsonify([entry.to_dict() for entry in ledger_entries]), 200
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
        
        # Create new ledger entry
        ledger_entry = LedgerEntry(
            id=ledger_data.get('id', str(uuid.uuid4())),
            from_person=ledger_data['fromPerson'],
            to_person=ledger_data['toPerson'],
            amount=float(ledger_data['amount']),
            date=datetime.strptime(ledger_data['date'], '%Y-%m-%d').date(),
            description=ledger_data.get('description', '')
        )
        
        db.session.add(ledger_entry)
        db.session.commit()
        
        return jsonify(ledger_entry.to_dict()), 201
            
    except Exception as e:
        print(f"Error adding ledger entry: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to add ledger entry'}), 500

@app.route('/api/ledger/<entry_id>', methods=['DELETE'])
def delete_ledger_entry(entry_id):
    """Delete a ledger entry"""
    try:
        ledger_entry = LedgerEntry.query.get_or_404(entry_id)
        db.session.delete(ledger_entry)
        db.session.commit()
        
        return jsonify({'message': 'Ledger entry deleted successfully'}), 200
            
    except Exception as e:
        print(f"Error deleting ledger entry: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to delete ledger entry'}), 500

# API Routes for Pocket Money
@app.route('/api/pocket-money', methods=['GET'])
def get_pocket_money():
    """Get all pocket money entries"""
    try:
        pocket_money_entries = PocketMoney.query.all()
        return jsonify([entry.to_dict() for entry in pocket_money_entries]), 200
    except Exception as e:
        print(f"Error getting pocket money: {e}")
        return jsonify({'error': 'Failed to retrieve pocket money entries'}), 500

@app.route('/api/pocket-money', methods=['POST'])
def add_pocket_money():
    """Add a new pocket money entry"""
    try:
        pocket_data = request.get_json()
        
        if not pocket_data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate pocket money data
        is_valid, error_message = validate_pocket_money(pocket_data)
        if not is_valid:
            return jsonify({'error': error_message}), 400
        
        # Create new pocket money entry
        pocket_money = PocketMoney(
            id=pocket_data.get('id', str(uuid.uuid4())),
            person_name=pocket_data['personName'],
            amount=float(pocket_data['amount']),
            date=datetime.strptime(pocket_data['date'], '%Y-%m-%d').date(),
            given_by=pocket_data['givenBy'],
            purpose=pocket_data.get('purpose', '')
        )
        
        db.session.add(pocket_money)
        db.session.commit()
        
        return jsonify(pocket_money.to_dict()), 201
            
    except Exception as e:
        print(f"Error adding pocket money: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to add pocket money'}), 500

@app.route('/api/pocket-money/<entry_id>', methods=['DELETE'])
def delete_pocket_money(entry_id):
    """Delete a pocket money entry"""
    try:
        pocket_money = PocketMoney.query.get_or_404(entry_id)
        db.session.delete(pocket_money)
        db.session.commit()
        
        return jsonify({'message': 'Pocket money entry deleted successfully'}), 200
            
    except Exception as e:
        print(f"Error deleting pocket money: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to delete pocket money entry'}), 500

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

def migrate_json_data():
    """Migrate data from JSON files to database"""
    try:
        # Migrate expenses
        if os.path.exists(EXPENSES_FILE):
            expenses_data = load_json_file(EXPENSES_FILE, [])
            for expense_data in expenses_data:
                existing = Expense.query.get(expense_data.get('id'))
                if not existing:
                    expense = Expense(
                        id=expense_data.get('id', str(uuid.uuid4())),
                        name=expense_data['name'],
                        amount=float(expense_data['amount']),
                        date=datetime.strptime(expense_data['date'], '%Y-%m-%d').date(),
                        category=expense_data['category'],
                        paid_by=expense_data.get('paidBy', '')
                    )
                    db.session.add(expense)
            
        # Migrate ledger entries
        if os.path.exists(LEDGER_FILE):
            ledger_data = load_json_file(LEDGER_FILE, [])
            for entry_data in ledger_data:
                existing = LedgerEntry.query.get(entry_data.get('id'))
                if not existing:
                    ledger_entry = LedgerEntry(
                        id=entry_data.get('id', str(uuid.uuid4())),
                        from_person=entry_data['fromPerson'],
                        to_person=entry_data['toPerson'],
                        amount=float(entry_data['amount']),
                        date=datetime.strptime(entry_data['date'], '%Y-%m-%d').date(),
                        description=entry_data.get('description', '')
                    )
                    db.session.add(ledger_entry)
        
        # Migrate pocket money entries
        if os.path.exists(POCKET_MONEY_FILE):
            pocket_data = load_json_file(POCKET_MONEY_FILE, [])
            for entry_data in pocket_data:
                existing = PocketMoney.query.get(entry_data.get('id'))
                if not existing:
                    pocket_money = PocketMoney(
                        id=entry_data.get('id', str(uuid.uuid4())),
                        person_name=entry_data['personName'],
                        amount=float(entry_data['amount']),
                        date=datetime.strptime(entry_data['date'], '%Y-%m-%d').date(),
                        given_by=entry_data['givenBy'],
                        purpose=entry_data.get('purpose', '')
                    )
                    db.session.add(pocket_money)
        
        db.session.commit()
        print("Data migration completed successfully")
    except Exception as e:
        print(f"Error during data migration: {e}")
        db.session.rollback()

if __name__ == '__main__':
    print("Starting Family Expense Tracker server...")
    print("Visit http://localhost:5000 to access the application")
    
    with app.app_context():
        # Create database tables
        db.create_all()
        # Migrate existing JSON data
        migrate_json_data()
    
    # Run on port 5000 for frontend visibility
    app.run(host='0.0.0.0', port=5000, debug=True)
