from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from twilio.rest import Client

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

JWT_SECRET = os.getenv('JWT_SECRET', 'veggie-handler-secret-key-2025')
JWT_ALGORITHM = 'HS256'

twilio_client = None
if os.getenv('TWILIO_ACCOUNT_SID') and os.getenv('TWILIO_AUTH_TOKEN'):
    twilio_client = Client(os.getenv('TWILIO_ACCOUNT_SID'), os.getenv('TWILIO_AUTH_TOKEN'))

# ===== MODELS =====

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: Optional[str] = None
    phone: Optional[str] = None
    password_hash: str
    role: str  # Owner, Manager, Worker, Customer, Supplier
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    username: Optional[str] = None
    phone: Optional[str] = None
    password: str
    role: str
    name: str

class LoginRequest(BaseModel):
    identifier: str  # phone or username
    password: str

class Supplier(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    address: Optional[str] = None
    outstanding_balance: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SupplierCreate(BaseModel):
    name: str
    phone: str
    address: Optional[str] = None

class StockLot(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    supplier_id: str
    supplier_name: str
    item_name: str
    quantity_received: float
    quantity_remaining: float
    supplier_rate: float
    selling_rate: float
    commission_per_unit: float
    date_received: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StockLotCreate(BaseModel):
    supplier_id: str
    item_name: str
    quantity_received: float
    supplier_rate: float
    selling_rate: float
    commission_per_unit: float

class Customer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    address: Optional[str] = None
    total_dues: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CustomerCreate(BaseModel):
    name: str
    phone: str
    address: Optional[str] = None

class InvoiceItem(BaseModel):
    stock_lot_id: str
    item_name: str
    quantity: float
    rate: float
    amount: float

class CustomerInvoice(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    customer_name: str
    items: List[InvoiceItem]
    total_amount: float
    paid_amount: float
    due_amount: float
    payment_mode: str  # Cash, UPI, Bank
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CustomerInvoiceCreate(BaseModel):
    customer_id: str
    items: List[InvoiceItem]
    paid_amount: float
    payment_mode: str

class SupplierBill(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    supplier_id: str
    supplier_name: str
    stock_lot_id: str
    item_name: str
    quantity_sold: float
    gross_amount: float
    commission_amount: float
    net_payable: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CashTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # Income, Expense
    category: str  # Customer Payment, Supplier Payment, Salary, Other
    amount: float
    payment_mode: str  # Cash, UPI, Bank
    description: str
    linked_to: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CashTransactionCreate(BaseModel):
    type: str
    category: str
    amount: float
    payment_mode: str
    description: str
    linked_to: Optional[str] = None

class Salary(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    amount: float
    month: str  # YYYY-MM
    status: str  # Pending, Approved, Paid
    approved_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SalaryCreate(BaseModel):
    user_id: str
    amount: float
    month: str

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    message: str
    type: str  # low_stock, customer_purchase, due_limit, payment
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class NotificationCreate(BaseModel):
    user_id: str
    title: str
    message: str
    type: str

# ===== AUTH HELPERS =====

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0})
        if not user:
            raise HTTPException(status_code=401, detail='User not found')
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail='Token expired')
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail='Invalid token')

# ===== AUTH ENDPOINTS =====

@api_router.post('/auth/register')
async def register(user_data: UserCreate):
    existing = await db.users.find_one({
        '$or': [
            {'username': user_data.username} if user_data.username else {},
            {'phone': user_data.phone} if user_data.phone else {}
        ]
    })
    if existing:
        raise HTTPException(status_code=400, detail='User already exists')
    
    user = User(
        username=user_data.username,
        phone=user_data.phone,
        password_hash=hash_password(user_data.password),
        role=user_data.role,
        name=user_data.name
    )
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    token = create_token(user.id, user.role)
    return {'token': token, 'user': {'id': user.id, 'name': user.name, 'role': user.role}}

@api_router.post('/auth/login')
async def login(login_data: LoginRequest):
    user = await db.users.find_one({
        '$or': [
            {'username': login_data.identifier},
            {'phone': login_data.identifier}
        ]
    }, {'_id': 0})
    
    if not user or not verify_password(login_data.password, user['password_hash']):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    
    token = create_token(user['id'], user['role'])
    return {'token': token, 'user': {'id': user['id'], 'name': user['name'], 'role': user['role']}}

# ===== SUPPLIERS =====

@api_router.post('/suppliers', response_model=Supplier)
async def create_supplier(supplier_data: SupplierCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    supplier = Supplier(**supplier_data.model_dump())
    doc = supplier.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.suppliers.insert_one(doc)
    return supplier

@api_router.get('/suppliers', response_model=List[Supplier])
async def get_suppliers(current_user: dict = Depends(get_current_user)):
    suppliers = await db.suppliers.find({}, {'_id': 0}).to_list(1000)
    for s in suppliers:
        if isinstance(s['created_at'], str):
            s['created_at'] = datetime.fromisoformat(s['created_at'])
    return suppliers

# ===== STOCK =====

@api_router.post('/stock', response_model=StockLot)
async def create_stock_lot(stock_data: StockLotCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    supplier = await db.suppliers.find_one({'id': stock_data.supplier_id}, {'_id': 0})
    if not supplier:
        raise HTTPException(status_code=404, detail='Supplier not found')
    
    stock_lot = StockLot(
        **stock_data.model_dump(),
        supplier_name=supplier['name'],
        quantity_remaining=stock_data.quantity_received
    )
    doc = stock_lot.model_dump()
    doc['date_received'] = doc['date_received'].isoformat()
    await db.stock_lots.insert_one(doc)
    return stock_lot

@api_router.get('/stock', response_model=List[StockLot])
async def get_stock(current_user: dict = Depends(get_current_user)):
    stock_lots = await db.stock_lots.find({}, {'_id': 0}).to_list(1000)
    for s in stock_lots:
        if isinstance(s['date_received'], str):
            s['date_received'] = datetime.fromisoformat(s['date_received'])
    return stock_lots

# ===== CUSTOMERS =====

@api_router.post('/customers', response_model=Customer)
async def create_customer(customer_data: CustomerCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    customer = Customer(**customer_data.model_dump())
    doc = customer.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.customers.insert_one(doc)
    return customer

@api_router.get('/customers', response_model=List[Customer])
async def get_customers(current_user: dict = Depends(get_current_user)):
    customers = await db.customers.find({}, {'_id': 0}).to_list(1000)
    for c in customers:
        if isinstance(c['created_at'], str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    return customers

# ===== INVOICES =====

@api_router.post('/invoices', response_model=CustomerInvoice)
async def create_invoice(invoice_data: CustomerInvoiceCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    customer = await db.customers.find_one({'id': invoice_data.customer_id}, {'_id': 0})
    if not customer:
        raise HTTPException(status_code=404, detail='Customer not found')
    
    total_amount = sum(item.amount for item in invoice_data.items)
    due_amount = total_amount - invoice_data.paid_amount
    
    # Update stock
    for item in invoice_data.items:
        stock_lot = await db.stock_lots.find_one({'id': item.stock_lot_id}, {'_id': 0})
        if not stock_lot or stock_lot['quantity_remaining'] < item.quantity:
            raise HTTPException(status_code=400, detail=f'Insufficient stock for {item.item_name}')
        
        new_remaining = stock_lot['quantity_remaining'] - item.quantity
        await db.stock_lots.update_one(
            {'id': item.stock_lot_id},
            {'$set': {'quantity_remaining': new_remaining}}
        )
        
        # Create supplier bill
        quantity_sold = item.quantity
        gross = quantity_sold * stock_lot['supplier_rate']
        commission = quantity_sold * stock_lot['commission_per_unit']
        net = gross - commission
        
        supplier_bill = SupplierBill(
            supplier_id=stock_lot['supplier_id'],
            supplier_name=stock_lot['supplier_name'],
            stock_lot_id=stock_lot['id'],
            item_name=stock_lot['item_name'],
            quantity_sold=quantity_sold,
            gross_amount=gross,
            commission_amount=commission,
            net_payable=net
        )
        bill_doc = supplier_bill.model_dump()
        bill_doc['created_at'] = bill_doc['created_at'].isoformat()
        await db.supplier_bills.insert_one(bill_doc)
    
    # Update customer dues
    await db.customers.update_one(
        {'id': invoice_data.customer_id},
        {'$inc': {'total_dues': due_amount}}
    )
    
    # Create invoice
    invoice = CustomerInvoice(
        customer_id=invoice_data.customer_id,
        customer_name=customer['name'],
        items=invoice_data.items,
        total_amount=total_amount,
        paid_amount=invoice_data.paid_amount,
        due_amount=due_amount,
        payment_mode=invoice_data.payment_mode
    )
    doc = invoice.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.customer_invoices.insert_one(doc)
    
    # Create notification
    notif = Notification(
        user_id=invoice_data.customer_id,
        title='Purchase Receipt',
        message=f'Invoice created for ₹{total_amount}. Due: ₹{due_amount}',
        type='customer_purchase'
    )
    notif_doc = notif.model_dump()
    notif_doc['created_at'] = notif_doc['created_at'].isoformat()
    await db.notifications.insert_one(notif_doc)
    
    return invoice

@api_router.get('/invoices', response_model=List[CustomerInvoice])
async def get_invoices(current_user: dict = Depends(get_current_user)):
    invoices = await db.customer_invoices.find({}, {'_id': 0}).to_list(1000)
    for inv in invoices:
        if isinstance(inv['created_at'], str):
            inv['created_at'] = datetime.fromisoformat(inv['created_at'])
    return invoices

# ===== CASH TRANSACTIONS =====

@api_router.post('/transactions', response_model=CashTransaction)
async def create_transaction(txn_data: CashTransactionCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    transaction = CashTransaction(**txn_data.model_dump())
    doc = transaction.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.cash_transactions.insert_one(doc)
    return transaction

@api_router.get('/transactions', response_model=List[CashTransaction])
async def get_transactions(current_user: dict = Depends(get_current_user)):
    transactions = await db.cash_transactions.find({}, {'_id': 0}).to_list(1000)
    for t in transactions:
        if isinstance(t['created_at'], str):
            t['created_at'] = datetime.fromisoformat(t['created_at'])
    return transactions

# ===== SALARIES =====

@api_router.post('/salaries', response_model=Salary)
async def create_salary(salary_data: SalaryCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'Owner':
        raise HTTPException(status_code=403, detail='Permission denied')
    
    user = await db.users.find_one({'id': salary_data.user_id}, {'_id': 0})
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    
    salary = Salary(
        user_id=salary_data.user_id,
        user_name=user['name'],
        amount=salary_data.amount,
        month=salary_data.month,
        status='Pending'
    )
    doc = salary.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.salaries.insert_one(doc)
    return salary

@api_router.get('/salaries', response_model=List[Salary])
async def get_salaries(current_user: dict = Depends(get_current_user)):
    if current_user['role'] == 'Worker':
        salaries = await db.salaries.find({'user_id': current_user['id']}, {'_id': 0}).to_list(1000)
    else:
        salaries = await db.salaries.find({}, {'_id': 0}).to_list(1000)
    
    for s in salaries:
        if isinstance(s['created_at'], str):
            s['created_at'] = datetime.fromisoformat(s['created_at'])
    return salaries

@api_router.patch('/salaries/{salary_id}/approve')
async def approve_salary(salary_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'Owner':
        raise HTTPException(status_code=403, detail='Permission denied')
    
    result = await db.salaries.update_one(
        {'id': salary_id},
        {'$set': {'status': 'Approved', 'approved_by': current_user['id']}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail='Salary not found')
    
    return {'message': 'Salary approved'}

# ===== NOTIFICATIONS =====

@api_router.get('/notifications', response_model=List[Notification])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find({'user_id': current_user['id']}, {'_id': 0}).sort('created_at', -1).to_list(100)
    for n in notifications:
        if isinstance(n['created_at'], str):
            n['created_at'] = datetime.fromisoformat(n['created_at'])
    return notifications

@api_router.patch('/notifications/{notification_id}/read')
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.notifications.update_one(
        {'id': notification_id, 'user_id': current_user['id']},
        {'$set': {'is_read': True}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail='Notification not found')
    
    return {'message': 'Notification marked as read'}

# ===== REPORTS =====

@api_router.get('/reports/profit')
async def get_profit_report(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    # Calculate profit from invoices
    invoices = await db.customer_invoices.find({}, {'_id': 0}).to_list(1000)
    bills = await db.supplier_bills.find({}, {'_id': 0}).to_list(1000)
    salaries = await db.salaries.find({'status': 'Paid'}, {'_id': 0}).to_list(1000)
    expenses = await db.cash_transactions.find({'type': 'Expense'}, {'_id': 0}).to_list(1000)
    
    total_sales = sum(inv['total_amount'] for inv in invoices)
    total_commission = sum(bill['commission_amount'] for bill in bills)
    total_salaries = sum(sal['amount'] for sal in salaries)
    total_expenses = sum(exp['amount'] for exp in expenses)
    
    profit = total_sales - total_commission - total_salaries - total_expenses
    
    return {
        'total_sales': total_sales,
        'total_commission': total_commission,
        'total_salaries': total_salaries,
        'total_expenses': total_expenses,
        'net_profit': profit
    }

@api_router.get('/reports/stock')
async def get_stock_report(current_user: dict = Depends(get_current_user)):
    stock_lots = await db.stock_lots.find({}, {'_id': 0}).to_list(1000)
    return stock_lots

@api_router.get('/reports/dues')
async def get_dues_report(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    customers = await db.customers.find({'total_dues': {'$gt': 0}}, {'_id': 0}).to_list(1000)
    return customers

# ===== DASHBOARD STATS =====

@api_router.get('/dashboard/stats')
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['Owner', 'Manager']:
        raise HTTPException(status_code=403, detail='Permission denied')
    
    total_customers = await db.customers.count_documents({})
    total_suppliers = await db.suppliers.count_documents({})
    low_stock = await db.stock_lots.count_documents({'quantity_remaining': {'$lt': 10}})
    
    invoices = await db.customer_invoices.find({}, {'_id': 0}).to_list(1000)
    total_sales = sum(inv['total_amount'] for inv in invoices)
    
    customers = await db.customers.find({}, {'_id': 0}).to_list(1000)
    total_dues = sum(c['total_dues'] for c in customers)
    
    return {
        'total_customers': total_customers,
        'total_suppliers': total_suppliers,
        'low_stock_items': low_stock,
        'total_sales': total_sales,
        'total_dues': total_dues
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=['*'],
    allow_headers=['*'],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event('shutdown')
async def shutdown_db_client():
    client.close()