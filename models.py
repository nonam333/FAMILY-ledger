from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from sqlalchemy.orm import DeclarativeBase

class Base(DeclarativeBase):
    pass

db = SQLAlchemy(model_class=Base)

class Expense(db.Model):
    __tablename__ = 'expenses'
    
    id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    date = db.Column(db.Date, nullable=False)
    category = db.Column(db.String(100), nullable=False)
    paid_by = db.Column(db.String(100), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'amount': self.amount,
            'date': self.date.isoformat(),
            'category': self.category,
            'paidBy': self.paid_by,
            'timestamp': self.timestamp.isoformat()
        }

class LedgerEntry(db.Model):
    __tablename__ = 'ledger_entries'
    
    id = db.Column(db.String(50), primary_key=True)
    from_person = db.Column(db.String(100), nullable=False)
    to_person = db.Column(db.String(100), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    date = db.Column(db.Date, nullable=False)
    description = db.Column(db.String(500), default='')
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'fromPerson': self.from_person,
            'toPerson': self.to_person,
            'amount': self.amount,
            'date': self.date.isoformat(),
            'description': self.description,
            'timestamp': self.timestamp.isoformat()
        }

class PocketMoney(db.Model):
    __tablename__ = 'pocket_money'
    
    id = db.Column(db.String(50), primary_key=True)
    person_name = db.Column(db.String(100), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    date = db.Column(db.Date, nullable=False)
    given_by = db.Column(db.String(100), nullable=False)
    purpose = db.Column(db.String(255), default='')
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'personName': self.person_name,
            'amount': self.amount,
            'date': self.date.isoformat(),
            'givenBy': self.given_by,
            'purpose': self.purpose,
            'timestamp': self.timestamp.isoformat()
        }