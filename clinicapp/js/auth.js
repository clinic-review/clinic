/**
 * Authentication System for Clinic Management
 * Handles login, session management, and security
 */

class AuthenticationSystem {
    constructor() {
        this.isAuthenticated = false;
        this.currentUser = null;
        this.sessionTimeout = 30 * 60 * 1000; // 30 minutes
        this.sessionTimer = null;
        this.maxLoginAttempts = 5;
        this.lockoutDuration = 15 * 60 * 1000; // 15 minutes
        
        // Predefined users (in production, this would be in a secure database)
        this.users = {
            'admin': {
                username: 'admin',
                password: this.hashPassword('admin123'),
                displayName: 'مدير النظام',
                role: 'admin',
                permissions: ['read', 'write', 'delete', 'backup']
            },
            'doctor': {
                username: 'doctor',
                password: this.hashPassword('doctor123'),
                displayName: 'الطبيب',
                role: 'doctor',
                permissions: ['read', 'write']
            },
            'nurse': {
                username: 'nurse',
                password: this.hashPassword('nurse123'),
                displayName: 'الممرضة',
                role: 'nurse',
                permissions: ['read']
            }
        };
        
        this.initializeAuth();
    }
    
    // Simple hash function (in production, use bcrypt or similar)
    hashPassword(password) {
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return hash.toString();
    }
    
    initializeAuth() {
        // Check for existing session
        this.checkExistingSession();
        
        // Setup login form
        this.setupLoginForm();
        
        // Setup session management
        this.setupSessionManagement();
        
        console.log('Authentication System initialized');
    }
    
    setupLoginForm() {
        const loginForm = document.getElementById('login-form');
        const usernameField = document.getElementById('username');
        const passwordField = document.getElementById('password');
        
        if (!loginForm) return;
        
        // Remove existing event listeners
        const newForm = loginForm.cloneNode(true);
        loginForm.parentNode.replaceChild(newForm, loginForm);
        
        // Add new event listener
        newForm.addEventListener('submit', (e) => this.handleLogin(e));
        
        // Add real-time validation
        const newUsernameField = document.getElementById('username');
        const newPasswordField = document.getElementById('password');
        
        if (newUsernameField) {
            newUsernameField.addEventListener('input', () => this.clearFieldError('username'));
            newUsernameField.addEventListener('blur', () => this.validateField('username'));
        }
        
        if (newPasswordField) {
            newPasswordField.addEventListener('input', () => this.clearFieldError('password'));
            newPasswordField.addEventListener('blur', () => this.validateField('password'));
        }
        
        // Add show/hide password functionality
        this.addPasswordToggle();
    }
    
    addPasswordToggle() {
        const passwordField = document.getElementById('password');
        if (!passwordField) return;
        
        // Create toggle button
        const toggleButton = document.createElement('button');
        toggleButton.type = 'button';
        toggleButton.className = 'absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none';
        toggleButton.innerHTML = `
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
            </svg>
        `;
        
        // Make password field container relative
        const passwordContainer = passwordField.parentNode;
        passwordContainer.style.position = 'relative';
        
        // Add toggle functionality
        toggleButton.addEventListener('click', () => {
            const type = passwordField.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordField.setAttribute('type', type);
            
            // Update icon
            if (type === 'text') {
                toggleButton.innerHTML = `
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"></path>
                    </svg>
                `;
            } else {
                toggleButton.innerHTML = `
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                    </svg>
                `;
            }
        });
        
        passwordContainer.appendChild(toggleButton);
    }
    
    async handleLogin(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        // Show loading
        this.showLoginLoading(true);
        
        try {
            // Validate inputs
            if (!this.validateLoginForm(username, password)) {
                this.showLoginLoading(false);
                return;
            }
            
            // Check for account lockout
            if (this.isAccountLocked(username)) {
                this.showLoginError('الحساب مقفل مؤقتاً بسبب محاولات دخول خاطئة متكررة. حاول مرة أخرى بعد 15 دقيقة.');
                this.showLoginLoading(false);
                return;
            }
            
            // Simulate network delay for better UX
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Authenticate user
            const authResult = this.authenticateUser(username, password);
            
            if (authResult.success) {
                // Clear failed attempts
                this.clearFailedAttempts(username);
                
                // Set session
                this.setUserSession(authResult.user);
                
                // Show success and redirect
                this.showLoginSuccess(authResult.user.displayName);
                
                setTimeout(() => {
                    this.redirectToApp();
                }, 1500);
                
            } else {
                // Record failed attempt
                this.recordFailedAttempt(username);
                
                // Show error
                this.showLoginError(authResult.message);
                
                // Clear password field
                document.getElementById('password').value = '';
                document.getElementById('password').focus();
            }
            
        } catch (error) {
            console.error('Login error:', error);
            this.showLoginError('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
        } finally {
            this.showLoginLoading(false);
        }
    }
    
    validateLoginForm(username, password) {
        let isValid = true;
        
        // Clear previous errors
        this.clearAllErrors();
        
        // Validate username
        if (!username) {
            this.showFieldError('username', 'اسم المستخدم مطلوب');
            isValid = false;
        } else if (username.length < 3) {
            this.showFieldError('username', 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
            isValid = false;
        } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            this.showFieldError('username', 'اسم المستخدم يجب أن يحتوي على أحرف وأرقام فقط');
            isValid = false;
        }
        
        // Validate password
        if (!password) {
            this.showFieldError('password', 'كلمة المرور مطلوبة');
            isValid = false;
        } else if (password.length < 6) {
            this.showFieldError('password', 'كلمة المرور يجب أن تكون 6 أحرف على الأقل');
            isValid = false;
        }
        
        return isValid;
    }
    
    validateField(fieldName) {
        const field = document.getElementById(fieldName);
        if (!field) return;
        
        const value = field.value.trim();
        
        if (fieldName === 'username') {
            if (!value) {
                this.showFieldError('username', 'اسم المستخدم مطلوب');
            } else if (value.length < 3) {
                this.showFieldError('username', 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
            } else if (!/^[a-zA-Z0-9_]+$/.test(value)) {
                this.showFieldError('username', 'اسم المستخدم يجب أن يحتوي على أحرف وأرقام فقط');
            }
        } else if (fieldName === 'password') {
            if (!value) {
                this.showFieldError('password', 'كلمة المرور مطلوبة');
            } else if (value.length < 6) {
                this.showFieldError('password', 'كلمة المرور يجب أن تكون 6 أحرف على الأقل');
            }
        }
    }
    
    authenticateUser(username, password) {
        const hashedPassword = this.hashPassword(password);
        const user = this.users[username.toLowerCase()];
        
        if (!user) {
            return {
                success: false,
                message: 'اسم المستخدم غير صحيح'
            };
        }
        
        if (user.password !== hashedPassword) {
            return {
                success: false,
                message: 'كلمة المرور غير صحيحة'
            };
        }
        
        return {
            success: true,
            user: user,
            message: 'تم تسجيل الدخول بنجاح'
        };
    }
    
    // Session Management
    setUserSession(user) {
        this.isAuthenticated = true;
        this.currentUser = user;
        
        // Store in sessionStorage (not localStorage for security)
        const sessionData = {
            username: user.username,
            displayName: user.displayName,
            role: user.role,
            permissions: user.permissions,
            loginTime: Date.now()
        };
        
        sessionStorage.setItem('clinicSession', JSON.stringify(sessionData));
        
        // Start session timer
        this.startSessionTimer();
        
        console.log(`User ${user.displayName} logged in successfully`);
    }
    
    checkExistingSession() {
        const sessionData = sessionStorage.getItem('clinicSession');
        
        if (sessionData) {
            try {
                const session = JSON.parse(sessionData);
                const now = Date.now();
                const sessionAge = now - session.loginTime;
                
                // Check if session is still valid (30 minutes)
                if (sessionAge < this.sessionTimeout) {
                    const user = this.users[session.username];
                    if (user) {
                        this.setUserSession(user);
                        this.redirectToApp();
                        return true;
                    }
                }
            } catch (error) {
                console.error('Invalid session data:', error);
            }
        }
        
        // Clear invalid session
        this.clearSession();
        return false;
    }
    
    startSessionTimer() {
        // Clear existing timer
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
        }
        
        // Set new timer
        this.sessionTimer = setTimeout(() => {
            this.handleSessionTimeout();
        }, this.sessionTimeout);
    }
    
    handleSessionTimeout() {
        this.showSessionTimeoutWarning();
    }
    
    showSessionTimeoutWarning() {
        if (confirm('انتهت صلاحية الجلسة. هل تريد تجديد الجلسة؟')) {
            // Extend session
            this.startSessionTimer();
            
            // Update session timestamp
            const sessionData = JSON.parse(sessionStorage.getItem('clinicSession'));
            sessionData.loginTime = Date.now();
            sessionStorage.setItem('clinicSession', JSON.stringify(sessionData));
        } else {
            this.logout();
        }
    }
    
    logout() {
        this.clearSession();
        this.redirectToLogin();
        this.showLogoutMessage();
    }
    
    clearSession() {
        this.isAuthenticated = false;
        this.currentUser = null;
        sessionStorage.removeItem('clinicSession');
        
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
            this.sessionTimer = null;
        }
    }
    
    // Account Lockout Management
    recordFailedAttempt(username) {
        const key = `failedAttempts_${username}`;
        const attempts = JSON.parse(localStorage.getItem(key) || '[]');
        
        attempts.push(Date.now());
        
        // Keep only recent attempts (within lockout duration)
        const recentAttempts = attempts.filter(time => 
            Date.now() - time < this.lockoutDuration
        );
        
        localStorage.setItem(key, JSON.stringify(recentAttempts));
        
        // Show warning if approaching lockout
        if (recentAttempts.length >= this.maxLoginAttempts - 2) {
            const remaining = this.maxLoginAttempts - recentAttempts.length;
            this.showLoginWarning(`تحذير: ${remaining} محاولة متبقية قبل قفل الحساب`);
        }
    }
    
    clearFailedAttempts(username) {
        const key = `failedAttempts_${username}`;
        localStorage.removeItem(key);
    }
    
    isAccountLocked(username) {
        const key = `failedAttempts_${username}`;
        const attempts = JSON.parse(localStorage.getItem(key) || '[]');
        
        // Filter recent attempts
        const recentAttempts = attempts.filter(time => 
            Date.now() - time < this.lockoutDuration
        );
        
        return recentAttempts.length >= this.maxLoginAttempts;
    }
    
    // UI Helper Methods
    showLoginLoading(show) {
        const button = document.querySelector('#login-form button[type="submit"]');
        if (!button) return;
        
        if (show) {
            button.disabled = true;
            button.innerHTML = `
                <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                جاري تسجيل الدخول...
            `;
        } else {
            button.disabled = false;
            button.innerHTML = 'تسجيل الدخول';
        }
    }
    
    showLoginError(message) {
        this.showLoginMessage(message, 'error');
    }
    
    showLoginWarning(message) {
        this.showLoginMessage(message, 'warning');
    }
    
    showLoginSuccess(displayName) {
        this.showLoginMessage(`مرحباً ${displayName}! تم تسجيل الدخول بنجاح`, 'success');
    }
    
    showLoginMessage(message, type) {
        // Remove existing message
        const existingMessage = document.querySelector('.login-message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Create message element
        const messageDiv = document.createElement('div');
        messageDiv.className = `login-message mb-4 p-3 rounded-lg text-sm font-medium`;
        
        switch (type) {
            case 'error':
                messageDiv.className += ' bg-red-50 text-red-700 border border-red-200';
                messageDiv.innerHTML = `
                    <div class="flex items-center">
                        <svg class="w-4 h-4 ml-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path>
                        </svg>
                        ${message}
                    </div>
                `;
                break;
            case 'warning':
                messageDiv.className += ' bg-yellow-50 text-yellow-700 border border-yellow-200';
                messageDiv.innerHTML = `
                    <div class="flex items-center">
                        <svg class="w-4 h-4 ml-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
                        </svg>
                        ${message}
                    </div>
                `;
                break;
            case 'success':
                messageDiv.className += ' bg-green-50 text-green-700 border border-green-200';
                messageDiv.innerHTML = `
                    <div class="flex items-center">
                        <svg class="w-4 h-4 ml-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                        </svg>
                        ${message}
                    </div>
                `;
                break;
        }
        
        // Insert message
        const form = document.getElementById('login-form');
        if (form) {
            form.insertBefore(messageDiv, form.firstChild);
            
            // Auto-remove success messages
            if (type === 'success') {
                setTimeout(() => {
                    if (messageDiv.parentNode) {
                        messageDiv.remove();
                    }
                }, 3000);
            }
        }
    }
    
    showFieldError(fieldName, message) {
        const field = document.getElementById(fieldName);
        if (!field) return;
        
        // Add error styling to field
        field.classList.add('border-red-500', 'bg-red-50');
        field.classList.remove('border-gray-300');
        
        // Remove existing error message
        const existingError = field.parentNode.querySelector('.field-error');
        if (existingError) {
            existingError.remove();
        }
        
        // Add error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'field-error text-red-600 text-sm mt-1';
        errorDiv.textContent = message;
        
        field.parentNode.appendChild(errorDiv);
    }
    
    clearFieldError(fieldName) {
        const field = document.getElementById(fieldName);
        if (!field) return;
        
        // Remove error styling
        field.classList.remove('border-red-500', 'bg-red-50');
        field.classList.add('border-gray-300');
        
        // Remove error message
        const errorDiv = field.parentNode.querySelector('.field-error');
        if (errorDiv) {
            errorDiv.remove();
        }
    }
    
    clearAllErrors() {
        // Clear field errors
        ['username', 'password'].forEach(fieldName => {
            this.clearFieldError(fieldName);
        });
        
        // Clear login message
        const message = document.querySelector('.login-message');
        if (message) {
            message.remove();
        }
    }
    
    redirectToApp() {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('main-app').classList.remove('hidden');
        
        // Initialize app components
        this.initializeAppComponents();
    }
    
    redirectToLogin() {
        document.getElementById('main-app').classList.add('hidden');
        document.getElementById('login-screen').style.display = 'flex';
        
        // Clear form
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
        this.clearAllErrors();
    }
    
    showLogoutMessage() {
        this.showLoginMessage('تم تسجيل الخروج بنجاح', 'success');
    }
    
    initializeAppComponents() {
        // Initialize other app components after successful login
        if (window.clinicDB) {
            console.log('Database ready');
        }
        
        if (window.clinicServices) {
            console.log('Services ready');
        }
        
        if (window.uiHandlers) {
            console.log('UI Handlers ready');
        }
        
        // Add logout functionality to header
        this.addLogoutButton();
        
        // Show user info
        this.showUserInfo();
    }
    
    addLogoutButton() {
        const header = document.querySelector('header');
        if (!header || header.querySelector('.logout-btn')) return;
        
        const logoutBtn = document.createElement('button');
        logoutBtn.className = 'logout-btn absolute left-4 top-1/2 transform -translate-y-1/2 bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm transition duration-200';
        logoutBtn.innerHTML = '🚪 خروج';
        logoutBtn.addEventListener('click', () => {
            if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
                this.logout();
            }
        });
        
        header.style.position = 'relative';
        header.appendChild(logoutBtn);
    }
    
    showUserInfo() {
        if (!this.currentUser) return;
        
        const header = document.querySelector('header h1');
        if (header && !header.querySelector('.user-info')) {
            const userInfo = document.createElement('span');
            userInfo.className = 'user-info block text-sm font-normal opacity-75 mt-1';
            userInfo.textContent = `مرحباً، ${this.currentUser.displayName}`;
            header.appendChild(userInfo);
        }
    }
    
    // Public methods for app integration
    getCurrentUser() {
        return this.currentUser;
    }
    
    hasPermission(permission) {
        return this.currentUser && this.currentUser.permissions.includes(permission);
    }
    
    requireAuth() {
        if (!this.isAuthenticated) {
            this.redirectToLogin();
            return false;
        }
        return true;
    }
    
    setupSessionManagement() {
        // Handle page visibility changes
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.isAuthenticated) {
                // Page became visible, check session validity
                this.checkExistingSession();
            }
        });
        
        // Handle beforeunload
        window.addEventListener('beforeunload', () => {
            if (this.isAuthenticated) {
                // Update session timestamp
                const sessionData = JSON.parse(sessionStorage.getItem('clinicSession'));
                if (sessionData) {
                    sessionData.lastActivity = Date.now();
                    sessionStorage.setItem('clinicSession', JSON.stringify(sessionData));
                }
            }
        });
    }
}

// Initialize authentication system when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.authSystem = new AuthenticationSystem();
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthenticationSystem;
}