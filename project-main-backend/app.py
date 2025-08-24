from flask import Flask, request, jsonify
from flask_cors import CORS
import jwt
from datetime import datetime, timedelta, date
from functools import wraps
import mysql.connector
from mysql.connector import Error
import logging


JWT_SECRET = 'maurice'

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def connect_to_db():
    try:
        conn = mysql.connector.connect(
            host='localhost',
            user='root',
            password='root',
            database='ems_db'
        )
        return conn
    except Error as e:
        logger.error(f"Error connecting to MySQL: {e}")
        return None

def create_tables():
    conn = connect_to_db()
    if not conn:
        logger.error("Failed to connect to database for table creation")
        return
        
    cursor = conn.cursor()
    try:
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS departments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL UNIQUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        ''')
        
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS employees (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                email VARCHAR(100) NOT NULL UNIQUE,
                phone VARCHAR(20),
                role ENUM('employee', 'manager', 'hr') DEFAULT 'employee',
                department_id INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
            );
        ''')
        
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS salaries (
                id INT AUTO_INCREMENT PRIMARY KEY,
                employee_id INT NOT NULL,
                base_salary DECIMAL(12,2) NOT NULL DEFAULT 0.00,
                bonus DECIMAL(12,2) DEFAULT 0.00,
                total_salary DECIMAL(12,2) GENERATED ALWAYS AS (base_salary + COALESCE(bonus, 0)) STORED,
                effective_date DATE DEFAULT (CURRENT_DATE),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
            );
        ''')
        
        
        default_departments = [
            'Human Resources', 'Engineering', 'Marketing', 'Sales', 
            'Finance', 'Operations', 'IT Support', 'Research & Development'
        ]
        
        for dept_name in default_departments:
            cursor.execute('''
                INSERT IGNORE INTO departments (name) VALUES (%s)
            ''', (dept_name,))
        
        conn.commit()
        logger.info("Tables created successfully")
    except Error as e:
        logger.error(f"Error creating tables: {e}")
    finally:
        cursor.close()
        conn.close()

create_tables()


def generate_token(user_id, role):
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.utcnow() + timedelta(hours=1)
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm='HS256')
    return token

def verify_token(token):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

def login_required(role=None):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get('Authorization')
            if not auth_header:
                return jsonify({'success': False, 'error': 'Token is missing'}), 401
            try:
                token = auth_header.split(" ")[1]
                payload = verify_token(token)
                if payload is None:
                    return jsonify({'success': False, 'error': 'Invalid or expired token'}), 401
                if role is not None and payload['role'] != role:
                    return jsonify({'success': False, 'error': 'Unauthorized access'}), 403
                request.user_id = payload['user_id']
                request.user_role = payload['role']
            except Exception as e:
                logger.error(f"Token validation error: {e}")
                return jsonify({'success': False, 'error': 'Token is invalid'}), 401
            return func(*args, **kwargs)
        return wrapper
    return decorator

def validate_employee_data(data, is_update=False):
    """Validate employee data and return errors if any"""
    errors = []
    
    if not is_update or 'username' in data:
        if not data.get('username') or not data['username'].strip():
            errors.append("Username is required")
        elif len(data['username']) < 3:
            errors.append("Username must be at least 3 characters long")
    
    if not is_update or 'password' in data:
        if not is_update and (not data.get('password') or not data['password'].strip()):
            errors.append("Password is required")
        elif data.get('password') and len(data['password']) < 4:
            errors.append("Password must be at least 4 characters long")
    
    if not is_update or 'email' in data:
        if not data.get('email') or not data['email'].strip():
            errors.append("Email is required")
        elif '@' not in data['email']:
            errors.append("Please provide a valid email address")
    
    if not is_update or 'department' in data:
        if not data.get('department') or not data['department'].strip():
            errors.append("Department is required")
    
    if not is_update or 'base_salary' in data:
        try:
            if data.get('base_salary') is not None:
                salary = float(data['base_salary'])
                if salary < 0:
                    errors.append("Base salary must be a positive number")
        except (ValueError, TypeError):
            errors.append("Base salary must be a valid number")
    
    if 'bonus' in data:
        try:
            if data.get('bonus') is not None:
                bonus = float(data['bonus'])
                if bonus < 0:
                    errors.append("Bonus must be a positive number")
        except (ValueError, TypeError):
            errors.append("Bonus must be a valid number")
    
    return errors

def get_or_create_department(department_name, cursor):
    """Get department ID by name, create if doesn't exist"""
    cursor.execute('SELECT id FROM departments WHERE name = %s', (department_name,))
    result = cursor.fetchone()
    
    if result:
        return result[0]
    else:
        cursor.execute('INSERT INTO departments (name) VALUES (%s)', (department_name,))
        return cursor.lastrowid


@app.route('/departments', methods=["GET"])
@login_required(role='manager')
def get_departments():
    try:
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor(dictionary=True)
        cursor.execute('SELECT id, name FROM departments ORDER BY name')
        departments = cursor.fetchall()
        
        return jsonify({'success': True, 'data': departments}), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while fetching departments: {e}")
        return jsonify({'success': False, 'error': 'Failed to fetch departments'}), 500
    except Exception as e:
        logger.error(f"Error fetching departments: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()


@app.route('/add_employee', methods=["POST"])
@login_required(role='manager')
def add_employee():
    try:
        data = request.json
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400
        
        
        validation_errors = validate_employee_data(data)
        if validation_errors:
            return jsonify({
                'success': False, 
                'error': 'Validation failed', 
                'details': validation_errors
            }), 400
        
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor()
        
        
        cursor.execute('START TRANSACTION')
        
        
        cursor.execute('SELECT username, email FROM employees WHERE username = %s OR email = %s', 
                      (data["username"], data["email"]))
        existing = cursor.fetchone()
        if existing:
            cursor.execute('ROLLBACK')
            if existing[0] == data["username"]:
                return jsonify({'success': False, 'error': 'Username already exists'}), 400
            else:
                return jsonify({'success': False, 'error': 'Email already exists'}), 400
        
        
        department_id = get_or_create_department(data["department"].strip(), cursor)
        
        
        cursor.execute('''
            INSERT INTO employees (username, password, email, phone, role, department_id)
            VALUES (%s, %s, %s, %s, %s, %s)
        ''', (
            data["username"].strip(), 
            data["password"],
            data["email"].strip().lower(), 
            data.get("phone", "").strip(),
            data.get("role", "employee"),
            department_id
        ))
        
        
        employee_id = cursor.lastrowid
        
        
        base_salary = float(data.get("base_salary", 0))
        bonus = float(data.get("bonus", 0))
        
        cursor.execute('''
            INSERT INTO salaries (employee_id, base_salary, bonus, effective_date)
            VALUES (%s, %s, %s, %s)
        ''', (employee_id, base_salary, bonus, date.today()))
        
        
        cursor.execute('COMMIT')
        logger.info(f"Employee {data['username']} added successfully")
        return jsonify({
            'success': True, 
            'message': 'Employee added successfully',
            'employee_id': employee_id
        }), 201
        
    except mysql.connector.IntegrityError as e:
        cursor.execute('ROLLBACK')
        logger.error(f"Database integrity error: {e}")
        if "Duplicate entry" in str(e):
            return jsonify({'success': False, 'error': 'Username or email already exists'}), 400
        return jsonify({'success': False, 'error': 'Database constraint violation'}), 400
    except Exception as e:
        if 'cursor' in locals():
            cursor.execute('ROLLBACK')
        logger.error(f"Error adding employee: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/view_employees', methods=["GET"])
@login_required(role='manager')
def view_employees():
    try:
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor(dictionary=True)
        cursor.execute('''
            SELECT 
                e.id,
                e.username,
                e.password,
                e.email,
                e.phone,
                e.role,
                e.created_at,
                d.name as department,
                s.base_salary,
                s.bonus,
                s.total_salary,
                s.effective_date
            FROM employees e 
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN salaries s ON e.id = s.employee_id
            ORDER BY e.id
        ''')
        employees = cursor.fetchall()
        
        
        for employee in employees:
            if employee.get('base_salary'):
                employee['base_salary'] = float(employee['base_salary'])
            if employee.get('bonus'):
                employee['bonus'] = float(employee['bonus'])
            if employee.get('total_salary'):
                employee['total_salary'] = float(employee['total_salary'])
            # Convert dates to strings
            if employee.get('created_at'):
                employee['created_at'] = employee['created_at'].isoformat()
            if employee.get('effective_date'):
                employee['effective_date'] = employee['effective_date'].isoformat()
        
        return jsonify(employees), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while fetching employees: {e}")
        return jsonify({'success': False, 'error': 'Failed to fetch employees'}), 500
    except Exception as e:
        logger.error(f"Error fetching employees: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/update_employee/<username>', methods=["PATCH"])
@login_required(role='manager')
def update_employee(username):
    try:
        data = request.json
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400
        
        
        validation_errors = validate_employee_data(data, is_update=True)
        if validation_errors:
            return jsonify({
                'success': False, 
                'error': 'Validation failed', 
                'details': validation_errors
            }), 400
        
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor()
        
        
        cursor.execute('START TRANSACTION')
        
        
        cursor.execute('SELECT id FROM employees WHERE username = %s', (username,))
        result = cursor.fetchone()
        if not result:
            cursor.execute('ROLLBACK')
            return jsonify({'success': False, 'error': 'Employee not found'}), 404
        
        employee_id = result[0]
        
        
        if 'email' in data:
            cursor.execute('SELECT id FROM employees WHERE email = %s AND username != %s', 
                          (data['email'].strip().lower(), username))
            if cursor.fetchone():
                cursor.execute('ROLLBACK')
                return jsonify({'success': False, 'error': 'Email already exists for another employee'}), 400
        
        
        employee_updates = []
        employee_params = []
        
        for field in ['password', 'email', 'phone', 'role']:
            if field in data and data[field] is not None and str(data[field]).strip() != "":
                employee_updates.append(f"{field} = %s")
                if field == 'email':
                    employee_params.append(data[field].strip().lower())
                else:
                    employee_params.append(str(data[field]).strip())
        
        
        if 'department' in data and data['department']:
            department_id = get_or_create_department(data["department"].strip(), cursor)
            employee_updates.append("department_id = %s")
            employee_params.append(department_id)
        
        if employee_updates:
            employee_params.append(username)
            employee_sql = f"UPDATE employees SET {', '.join(employee_updates)} WHERE username = %s"
            cursor.execute(employee_sql, employee_params)
        
        
        if any(field in data for field in ['base_salary', 'bonus']):
            
            cursor.execute('SELECT base_salary, bonus FROM salaries WHERE employee_id = %s', (employee_id,))
            salary_result = cursor.fetchone()
            
            if salary_result:
                current_base = float(salary_result[0] or 0)
                current_bonus = float(salary_result[1] or 0)
            else:
                current_base = 0
                current_bonus = 0
            
            new_base = float(data.get("base_salary", current_base))
            new_bonus = float(data.get("bonus", current_bonus))
            
            
            cursor.execute('''
                UPDATE salaries 
                SET base_salary = %s, bonus = %s, effective_date = %s 
                WHERE employee_id = %s
            ''', (new_base, new_bonus, date.today(), employee_id))
            
            
            if cursor.rowcount == 0:
                cursor.execute('''
                    INSERT INTO salaries (employee_id, base_salary, bonus, effective_date) 
                    VALUES (%s, %s, %s, %s)
                ''', (employee_id, new_base, new_bonus, date.today()))
        
        
        cursor.execute('COMMIT')
        logger.info(f"Employee {username} updated successfully")
        return jsonify({
            'success': True, 
            'message': 'Employee updated successfully'
        }), 200
        
    except mysql.connector.Error as e:
        if 'cursor' in locals():
            cursor.execute('ROLLBACK')
        logger.error(f"Database error while updating employee: {e}")
        return jsonify({'success': False, 'error': 'Database error occurred'}), 500
    except Exception as e:
        if 'cursor' in locals():
            cursor.execute('ROLLBACK')
        logger.error(f"Error updating employee: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/delete_employee', methods=["DELETE"])
@login_required(role='manager')
def delete_employee():
    try:
        data = request.json
        if not data or not data.get("username"):
            return jsonify({'success': False, 'error': 'Username is required'}), 400
            
        username = data.get("username").strip()
        
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor()
        
        
        cursor.execute('SELECT id, username FROM employees WHERE username = %s', (username,))
        employee = cursor.fetchone()
        if not employee:
            return jsonify({'success': False, 'error': 'Employee not found'}), 404
        
        
        cursor.execute('DELETE FROM employees WHERE id = %s', (employee[0],))
        conn.commit()
        
        logger.info(f"Employee {username} deleted successfully")
        return jsonify({
            'success': True, 
            'message': 'Employee deleted successfully'
        }), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while deleting employee: {e}")
        return jsonify({'success': False, 'error': 'Database error occurred'}), 500
    except Exception as e:
        logger.error(f"Error deleting employee: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/search_employees', methods=["GET"])
@login_required(role='manager')
def search_employees():
    try:
        query = request.args.get('query', '').strip()
        
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor(dictionary=True)
        
        if query:
            cursor.execute('''
                SELECT 
                    e.id,
                    e.username,
                    e.password,
                    e.email,
                    e.phone,
                    e.role,
                    e.created_at,
                    d.name as department,
                    s.base_salary,
                    s.bonus,
                    s.total_salary,
                    s.effective_date
                FROM employees e 
                LEFT JOIN departments d ON e.department_id = d.id
                LEFT JOIN salaries s ON e.id = s.employee_id
                WHERE e.username LIKE %s OR d.name LIKE %s OR e.email LIKE %s
                ORDER BY e.id
            ''', (f'%{query}%', f'%{query}%', f'%{query}%'))
        else:
            cursor.execute('''
                SELECT 
                    e.id,
                    e.username,
                    e.password,
                    e.email,
                    e.phone,
                    e.role,
                    e.created_at,
                    d.name as department,
                    s.base_salary,
                    s.bonus,
                    s.total_salary,
                    s.effective_date
                FROM employees e 
                LEFT JOIN departments d ON e.department_id = d.id
                LEFT JOIN salaries s ON e.id = s.employee_id
                ORDER BY e.id
            ''')
        
        employees = cursor.fetchall()
        
        
        for employee in employees:
            if employee.get('base_salary'):
                employee['base_salary'] = float(employee['base_salary'])
            if employee.get('bonus'):
                employee['bonus'] = float(employee['bonus'])
            if employee.get('total_salary'):
                employee['total_salary'] = float(employee['total_salary'])
            
            if employee.get('created_at'):
                employee['created_at'] = employee['created_at'].isoformat()
            if employee.get('effective_date'):
                employee['effective_date'] = employee['effective_date'].isoformat()
        
        return jsonify(employees), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while searching employees: {e}")
        return jsonify({'success': False, 'error': 'Search failed'}), 500
    except Exception as e:
        logger.error(f"Error searching employees: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()


@app.route('/login', methods=['POST'])
def login():
    try:
        data = request.json
        if not data:
            return jsonify({'success': False, 'error': 'No credentials provided'}), 400
            
        username = data.get('username', '').strip()
        password = data.get('password', '')

        if not username or not password:
            return jsonify({'success': False, 'error': 'Username and password are required'}), 400

       
        if username == 'maurice' and password == '12345':
            token = generate_token(user_id=1, role='manager')
            logger.info(f"Manager {username} logged in successfully")
            return jsonify({
                'success': True, 
                'token': token, 
                'message': 'Login successful'
            }), 200

        
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor()
        cursor.execute('SELECT id, password, role FROM employees WHERE username = %s', (username,))
        user = cursor.fetchone()

        if user and user[1] == password:
            token = generate_token(user_id=user[0], role=user[2])
            logger.info(f"Employee {username} logged in successfully")
            return jsonify({
                'success': True, 
                'token': token, 
                'employeeId': user[0],
                'message': 'Login successful'
            }), 200
        else:
            logger.warning(f"Failed login attempt for username: {username}")
            return jsonify({'success': False, 'error': 'Invalid username or password'}), 401
            
    except mysql.connector.Error as e:
        logger.error(f"Database error during login: {e}")
        return jsonify({'success': False, 'error': 'Login failed due to server error'}), 500
    except Exception as e:
        logger.error(f"Error during login: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()


@app.route('/reports/department-distribution', methods=['GET'])
@login_required(role='manager')
def get_department_distribution():
    try:
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor(dictionary=True)
        cursor.execute('''
            SELECT 
                d.name as department, 
                COUNT(e.id) as employee_count,
                AVG(s.total_salary) as avg_salary
            FROM departments d
            LEFT JOIN employees e ON d.id = e.department_id
            LEFT JOIN salaries s ON e.id = s.employee_id
            GROUP BY d.id, d.name
            HAVING employee_count > 0
            ORDER BY employee_count DESC, d.name
        ''')
        results = cursor.fetchall()
        
        
        for result in results:
            if result.get('avg_salary'):
                result['avg_salary'] = float(result['avg_salary'])
        
        return jsonify({'success': True, 'data': results}), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while getting department distribution: {e}")
        return jsonify({'success': False, 'error': 'Failed to generate department report'}), 500
    except Exception as e:
        logger.error(f"Error getting department distribution: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/reports/salary-range', methods=['GET'])
@login_required(role='manager')
def get_salary_range_distribution():
    try:
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor(dictionary=True)
        cursor.execute('''
            SELECT 
                CASE 
                    WHEN s.total_salary < 50000 THEN 'Under $50K'
                    WHEN s.total_salary BETWEEN 50000 AND 75000 THEN '$50K - $75K'
                    WHEN s.total_salary BETWEEN 75001 AND 100000 THEN '$75K - $100K'
                    WHEN s.total_salary > 100000 THEN 'Above $100K'
                    ELSE 'Not Specified'
                END as salary_range,
                COUNT(*) as employee_count,
                AVG(s.total_salary) as avg_salary_in_range
            FROM employees e
            LEFT JOIN salaries s ON e.id = s.employee_id
            WHERE s.total_salary IS NOT NULL
            GROUP BY salary_range
            ORDER BY MIN(s.total_salary)
        ''')
        results = cursor.fetchall()
        
        
        for result in results:
            if result.get('avg_salary_in_range'):
                result['avg_salary_in_range'] = float(result['avg_salary_in_range'])
        
        return jsonify({'success': True, 'data': results}), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while getting salary range distribution: {e}")
        return jsonify({'success': False, 'error': 'Failed to generate salary report'}), 500
    except Exception as e:
        logger.error(f"Error getting salary range distribution: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/reports/employees-by-role', methods=['GET'])
@login_required(role='manager')
def get_employees_by_role():
    try:
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor(dictionary=True)
        cursor.execute('''
            SELECT 
                e.role,
                COUNT(e.id) as employee_count,
                AVG(s.total_salary) as avg_salary
            FROM employees e
            LEFT JOIN salaries s ON e.id = s.employee_id
            GROUP BY e.role
            ORDER BY employee_count DESC
        ''')
        results = cursor.fetchall()
        
        
        for result in results:
            if result.get('avg_salary'):
                result['avg_salary'] = float(result['avg_salary'])
        
        return jsonify({'success': True, 'data': results}), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while getting role distribution: {e}")
        return jsonify({'success': False, 'error': 'Failed to generate role report'}), 500
    except Exception as e:
        logger.error(f"Error getting role distribution: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/reports/summary', methods=['GET'])
@login_required(role='manager')
def get_summary_report():
    try:
        conn = connect_to_db()
        if not conn:
            return jsonify({'success': False, 'error': 'Database connection failed'}), 500
            
        cursor = conn.cursor(dictionary=True)
        
        
        cursor.execute('SELECT COUNT(*) as total_employees FROM employees')
        total_employees = cursor.fetchone()['total_employees']
        
        
        cursor.execute('''
            SELECT COUNT(DISTINCT e.department_id) as total_departments 
            FROM employees e 
            WHERE e.department_id IS NOT NULL
        ''')
        total_departments = cursor.fetchone()['total_departments']
        
        
        cursor.execute('SELECT AVG(total_salary) as avg_salary FROM salaries')
        avg_salary_result = cursor.fetchone()
        avg_salary = float(avg_salary_result['avg_salary']) if avg_salary_result['avg_salary'] else 0
        
        
        cursor.execute('''
            SELECT e.username, d.name as department, s.total_salary
            FROM employees e
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN salaries s ON e.id = s.employee_id
            WHERE s.total_salary IS NOT NULL
            ORDER BY s.total_salary DESC
            LIMIT 1
        ''')
        highest_paid = cursor.fetchone()
        if highest_paid and highest_paid.get('total_salary'):
            highest_paid['total_salary'] = float(highest_paid['total_salary'])
        
        return jsonify({
            'success': True, 
            'data': {
                'total_employees': total_employees,
                'total_departments': total_departments,
                'average_salary': avg_salary,
                'highest_paid_employee': highest_paid
            }
        }), 200
        
    except mysql.connector.Error as e:
        logger.error(f"Database error while getting summary report: {e}")
        return jsonify({'success': False, 'error': 'Failed to generate summary report'}), 500
    except Exception as e:
        logger.error(f"Error getting summary report: {e}")
        return jsonify({'success': False, 'error': 'Internal server error occurred'}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()


@app.route('/test_db')
def test_db():
    conn = connect_to_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            cursor.fetchone()
            cursor.close()
            conn.close()
            return jsonify({'success': True, 'message': 'Database connected successfully!'}), 200
        except Exception as e:
            logger.error(f"Database test error: {e}")
            return jsonify({'success': False, 'error': 'Database connection test failed!'}), 500
    else:
        return jsonify({'success': False, 'error': 'Database connection failed!'}), 500


@app.errorhandler(404)
def not_found(error):
    return jsonify({'success': False, 'error': 'Endpoint not found'}), 404

@app.errorhandler(405)
def method_not_allowed(error):
    return jsonify({'success': False, 'error': 'Method not allowed'}), 405

@app.errorhandler(500)
def internal_error(error):
    logger.error(f"Internal server error: {error}")
    return jsonify({'success': False, 'error': 'Internal server error'}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5000)