/**
 * Real-time Form Validation System
 * نظام التحقق الفوري من النماذج مع المؤشرات البصرية العربية
 * 
 * Features:
 * - Real-time validation as user types
 * - Arabic error messages
 * - Visual indicators (colors, icons)
 * - Non-intrusive design
 * - Maintains existing functionality
 */

class FormValidationSystem {
    constructor() {
        this.validationRules = new Map();
        this.fieldStates = new Map();
        this.debounceTimers = new Map();
        this.isInitialized = false;
        
        // Arabic error messages
        this.errorMessages = {
            required: 'هذا الحقل مطلوب',
            minLength: 'يجب أن يكون النص أطول من {min} أحرف',
            maxLength: 'يجب أن يكون النص أقصر من {max} حرف',
            numeric: 'يجب أن يحتوي على أرقام فقط',
            range: 'يجب أن تكون القيمة بين {min} و {max}',
            futureDate: 'التاريخ لا يمكن أن يكون في المستقبل',
            invalidDate: 'تاريخ غير صحيح',
            positiveNumber: 'يجب أن تكون القيمة أكبر من صفر',
            duplicateChildNumber: 'رقم الطفل موجود بالفعل',
            patientNotFound: 'المريض غير موجود'
        };
        
        this.init();
    }
    
    init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupValidation());
        } else {
            this.setupValidation();
        }
    }
    
    setupValidation() {
        this.defineValidationRules();
        this.attachEventListeners();
        this.addValidationStyles();
        this.isInitialized = true;
        console.log('Form Validation System initialized successfully');
    }
    
    defineValidationRules() {
        // Patient form validation rules
        this.addRule('child-number', {
            required: true,
            numeric: true,
            minLength: 1,
            maxLength: 10,
            custom: async (value) => await this.checkChildNumberUnique(value),
            skipInEditMode: true // Skip validation when editing existing patient
        });
        
        this.addRule('child-name', {
            required: true,
            minLength: 2,
            maxLength: 100,
            pattern: /^[\u0600-\u06FF\s\u0621-\u063A\u0641-\u064A\u0660-\u0669a-zA-Z\s]+$/,
            patternMessage: 'يجب أن يحتوي الاسم على أحرف عربية أو إنجليزية فقط'
        });
        
        this.addRule('address', {
            required: true,
            minLength: 5,
            maxLength: 200
        });
        
        this.addRule('gender', {
            required: true
        });
        
        this.addRule('birth-type', {
            required: true
        });
        
        this.addRule('feeding-type', {
            required: true
        });
        
        this.addRule('clinic', {
            required: true
        });
        
        // Visit form validation rules
        this.addRule('patient-id', {
            required: true,
            numeric: true,
            custom: async (value) => await this.checkPatientExists(value)
        });
        
        this.addRule('visit-type', {
            required: true
        });
        
        this.addRule('visit-date', {
            required: true,
            date: true,
            notFuture: true
        });
        
        this.addRule('complaint', {
            required: true,
            minLength: 5,
            maxLength: 500
        });
        
        this.addRule('age-value', {
            positiveNumber: true,
            range: { min: 0, max: 100 }
        });
        
        this.addRule('height', {
            positiveNumber: true,
            range: { min: 30, max: 120 }
        });
        
        this.addRule('head-circumference', {
            positiveNumber: true,
            range: { min: 10, max: 60 }
        });
        
        // Prescription form validation rules (conditional - only when adding prescription)
        this.addRule('medicine-name', {
            required: false, // Will be checked conditionally
            minLength: 2,
            maxLength: 100,
            conditionalRequired: 'prescription-context' // Only required when adding prescription
        });
        
        this.addRule('dosage', {
            required: false, // Will be checked conditionally
            positiveNumber: true,
            range: { min: 0.1, max: 100 },
            conditionalRequired: 'prescription-context'
        });
        
        this.addRule('dose-count', {
            required: false, // Will be checked conditionally
            positiveNumber: true,
            range: { min: 1, max: 10 },
            conditionalRequired: 'prescription-context'
        });
        
        this.addRule('duration', {
            required: false, // Will be checked conditionally
            positiveNumber: true,
            range: { min: 1, max: 365 },
            conditionalRequired: 'prescription-context'
        });
    }
    
    addRule(fieldId, rules) {
        this.validationRules.set(fieldId, rules);
    }
    
    attachEventListeners() {
        this.validationRules.forEach((rules, fieldId) => {
            const field = document.getElementById(fieldId);
            if (field) {
                // Real-time validation on input
                field.addEventListener('input', (e) => {
                    // Skip validation for disabled fields
                    if (e.target.disabled) return;
                    this.debounceValidation(fieldId, e.target.value);
                });
                
                // Immediate validation on blur
                field.addEventListener('blur', (e) => {
                    // Skip validation for disabled fields
                    if (e.target.disabled) return;
                    this.validateField(fieldId, e.target.value);
                });
                
                // Clear validation on focus
                field.addEventListener('focus', (e) => this.clearFieldValidation(fieldId));
            }
        });
    }
    
    debounceValidation(fieldId, value) {
        // Clear existing timer
        if (this.debounceTimers.has(fieldId)) {
            clearTimeout(this.debounceTimers.get(fieldId));
        }
        
        // Set new timer for debounced validation
        const timer = setTimeout(() => {
            this.validateField(fieldId, value);
        }, 500); // 500ms delay
        
        this.debounceTimers.set(fieldId, timer);
    }
    
    async validateField(fieldId, value) {
        const rules = this.validationRules.get(fieldId);
        if (!rules) return { isValid: true };
        
        const field = document.getElementById(fieldId);
        if (!field) return { isValid: true };
        
        // ALWAYS skip validation for disabled fields
        if (field.disabled) {
            const result = { isValid: true, message: 'محمي من التعديل' };
            this.updateFieldUI(fieldId, { isValid: true }); // Show as valid
            this.fieldStates.set(fieldId, result);
            return result;
        }
        
        try {
            const result = await this.applyValidationRules(fieldId, value, rules);
            this.updateFieldUI(fieldId, result);
            this.fieldStates.set(fieldId, result);
            return result;
        } catch (error) {
            console.error(`Validation error for field ${fieldId}:`, error);
            return { isValid: false, message: 'حدث خطأ في التحقق' };
        }
    }
    
    isInEditMode() {
        // Check if we're in edit mode by looking for currentEditingPatient
        return window.uiHandlers?.currentEditingPatient != null;
    }
    
    async applyValidationRules(fieldId, value, rules) {
        const trimmedValue = typeof value === 'string' ? value.trim() : value;
        
        // Check if this is a conditional required field
        const isConditionallyRequired = this.checkConditionalRequired(fieldId, rules);
        const isRequired = rules.required || isConditionallyRequired;
        
        // Required field check
        if (isRequired && (!trimmedValue || trimmedValue === '')) {
            return { isValid: false, message: this.errorMessages.required };
        }
        
        // Skip other validations if field is empty and not required
        if (!isRequired && (!trimmedValue || trimmedValue === '')) {
            return { isValid: true };
        }
        
        // Numeric validation
        if (rules.numeric && !/^\d+$/.test(trimmedValue)) {
            return { isValid: false, message: this.errorMessages.numeric };
        }
        
        // Length validations
        if (rules.minLength && trimmedValue.length < rules.minLength) {
            return { 
                isValid: false, 
                message: this.errorMessages.minLength.replace('{min}', rules.minLength) 
            };
        }
        
        if (rules.maxLength && trimmedValue.length > rules.maxLength) {
            return { 
                isValid: false, 
                message: this.errorMessages.maxLength.replace('{max}', rules.maxLength) 
            };
        }
        
        // Pattern validation
        if (rules.pattern && !rules.pattern.test(trimmedValue)) {
            return { 
                isValid: false, 
                message: rules.patternMessage || 'تنسيق غير صحيح' 
            };
        }
        
        // Positive number validation
        if (rules.positiveNumber) {
            const num = parseFloat(trimmedValue);
            if (isNaN(num) || num <= 0) {
                return { isValid: false, message: this.errorMessages.positiveNumber };
            }
        }
        
        // Range validation
        if (rules.range) {
            const num = parseFloat(trimmedValue);
            if (!isNaN(num) && (num < rules.range.min || num > rules.range.max)) {
                return { 
                    isValid: false, 
                    message: this.errorMessages.range
                        .replace('{min}', rules.range.min)
                        .replace('{max}', rules.range.max)
                };
            }
        }
        
        // Date validations
        if (rules.date) {
            const date = new Date(trimmedValue);
            if (isNaN(date.getTime())) {
                return { isValid: false, message: this.errorMessages.invalidDate };
            }
            
            if (rules.notFuture && date > new Date()) {
                return { isValid: false, message: this.errorMessages.futureDate };
            }
        }
        
        // Custom validation
        if (rules.custom && typeof rules.custom === 'function') {
            try {
                const customResult = await rules.custom(trimmedValue);
                if (!customResult.isValid) {
                    return customResult;
                }
            } catch (error) {
                console.error('Custom validation error:', error);
                return { isValid: false, message: 'حدث خطأ في التحقق' };
            }
        }
        
        return { isValid: true };
    }
    
    checkConditionalRequired(fieldId, rules) {
        if (!rules.conditionalRequired) {
            return false;
        }
        
        // For prescription fields, check if user is trying to add a prescription
        if (rules.conditionalRequired === 'prescription-context') {
            return this.isPrescriptionContextActive();
        }
        
        return false;
    }
    
    isPrescriptionContextActive() {
        // Check if any prescription field has content (indicating user wants to add prescription)
        const prescriptionFields = ['medicine-name', 'dosage', 'dose-count', 'duration'];
        
        return prescriptionFields.some(fieldId => {
            const field = document.getElementById(fieldId);
            if (!field) return false;
            
            const value = field.value ? field.value.trim() : '';
            return value !== '';
        });
    }
    
    async checkChildNumberUnique(childNumber) {
        if (!childNumber || !window.clinicDB || typeof window.clinicDB.getPatientByNumber !== 'function') {
            return { isValid: true };
        }
        
        try {
            const result = await window.clinicDB.getPatientByNumber(childNumber);
            if (result.success && result.data) {
                // Check if we're editing the same patient (allow keeping same number)
                const currentEditingPatient = window.uiHandlers?.currentEditingPatient;
                if (currentEditingPatient && currentEditingPatient.childNumber === childNumber) {
                    return { isValid: true }; // Same patient, allow it
                }
                
                return { 
                    isValid: false, 
                    message: this.errorMessages.duplicateChildNumber 
                };
            }
            return { isValid: true };
        } catch (error) {
            console.error('Error checking child number uniqueness:', error);
            return { isValid: true }; // Don't block on error
        }
    }
    
    async checkPatientExists(childNumber) {
        if (!childNumber || !window.clinicDB || typeof window.clinicDB.getPatientByNumber !== 'function') {
            return { isValid: true };
        }
        
        try {
            const result = await window.clinicDB.getPatientByNumber(childNumber);
            if (!result.success || !result.data) {
                return { 
                    isValid: false, 
                    message: this.errorMessages.patientNotFound 
                };
            }
            return { 
                isValid: true, 
                message: `✓ تم العثور على المريض: ${result.data.childName}`,
                patientData: result.data
            };
        } catch (error) {
            console.error('Error checking patient existence:', error);
            return { isValid: true }; // Don't block on error
        }
    }
    
    updateFieldUI(fieldId, validationResult) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        
        // Remove existing validation elements
        this.clearFieldValidation(fieldId);
        
        // Create validation message container
        const messageContainer = document.createElement('div');
        messageContainer.className = 'validation-message';
        messageContainer.setAttribute('data-field', fieldId);
        
        if (validationResult.isValid) {
            // Valid field styling
            field.classList.remove('border-red-500', 'bg-red-50', 'border-yellow-500', 'bg-yellow-50', 'validation-error');
            field.classList.add('border-green-500', 'bg-green-50');
            
            if (validationResult.message) {
                messageContainer.className += ' text-green-600';
                messageContainer.innerHTML = `<div class="flex items-center gap-2">
                    <svg class="validation-icon" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                    </svg>
                    <span>${validationResult.message}</span>
                </div>`;
            }
        } else {
            // Invalid field styling with shake animation
            field.classList.remove('border-green-500', 'bg-green-50', 'border-yellow-500', 'bg-yellow-50');
            field.classList.add('border-red-500', 'bg-red-50', 'validation-error');
            
            messageContainer.className += ' text-red-600';
            messageContainer.innerHTML = `<div class="flex items-center gap-2">
                <svg class="validation-icon" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
                </svg>
                <span>${validationResult.message}</span>
            </div>`;
            
            // Remove shake animation after it completes
            setTimeout(() => {
                field.classList.remove('validation-error');
            }, 500);
        }
        
        // Insert message after field
        if (validationResult.message) {
            field.parentNode.insertBefore(messageContainer, field.nextSibling);
        }
        
        // Update form section styling
        this.updateFormSectionStatus(fieldId);
    }
    
    updateFormSectionStatus(fieldId) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        
        // Find the parent form section
        const formSection = field.closest('.p-4') || field.closest('form') || field.closest('[id$="-management"]');
        if (!formSection) return;
        
        // Check all fields in this section
        const allFields = Array.from(formSection.querySelectorAll('input, select, textarea'))
            .filter(f => this.validationRules.has(f.id));
        
        let validCount = 0;
        let totalCount = 0;
        
        allFields.forEach(f => {
            const state = this.fieldStates.get(f.id);
            if (state) {
                totalCount++;
                if (state.isValid) validCount++;
            }
        });
        
        // Update section styling based on validation status
        formSection.classList.remove('form-section-valid', 'form-section-invalid');
        
        if (totalCount > 0) {
            if (validCount === totalCount) {
                formSection.classList.add('form-section-valid');
            } else if (validCount < totalCount) {
                formSection.classList.add('form-section-invalid');
            }
        }
    }
    
    showValidationLoading(fieldId) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        
        field.classList.add('field-validating');
        
        // Remove loading state after timeout
        setTimeout(() => {
            field.classList.remove('field-validating');
        }, 2000);
    }
    
    clearFieldValidation(fieldId) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        
        // Reset field styling
        field.classList.remove(
            'border-red-500', 'bg-red-50', 
            'border-green-500', 'bg-green-50',
            'border-yellow-500', 'bg-yellow-50',
            'validation-error', 'field-validating'
        );
        
        // Remove validation message
        const existingMessage = field.parentNode.querySelector(`[data-field="${fieldId}"]`);
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Update form section status
        this.updateFormSectionStatus(fieldId);
    }
    
    addValidationStyles() {
        // Add custom CSS for validation
        const style = document.createElement('style');
        style.textContent = `
            .validation-message {
                transition: all 0.3s ease;
                animation: fadeIn 0.3s ease;
                font-size: 0.875rem;
                font-weight: 500;
                margin-top: 0.25rem;
                padding: 0.5rem;
                border-radius: 0.375rem;
                backdrop-filter: blur(10px);
            }
            
            @keyframes fadeIn {
                from { opacity: 0; transform: translateY(-5px); }
                to { opacity: 1; transform: translateY(0); }
            }
            
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-5px); }
                75% { transform: translateX(5px); }
            }
            
            .validation-error {
                animation: shake 0.5s ease-in-out;
            }
            
            .border-red-500 {
                border-color: #ef4444 !important;
                box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1) !important;
            }
            
            .bg-red-50 {
                background-color: #fef2f2 !important;
            }
            
            .border-green-500 {
                border-color: #10b981 !important;
                box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1) !important;
            }
            
            .bg-green-50 {
                background-color: #f0fdf4 !important;
            }
            
            .border-yellow-500 {
                border-color: #f59e0b !important;
                box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.1) !important;
            }
            
            .bg-yellow-50 {
                background-color: #fffbeb !important;
            }
            
            .text-red-600 {
                color: #dc2626;
                background-color: rgba(239, 68, 68, 0.1);
                border-left: 3px solid #ef4444;
            }
            
            .text-green-600 {
                color: #059669;
                background-color: rgba(16, 185, 129, 0.1);
                border-left: 3px solid #10b981;
            }
            
            .text-yellow-600 {
                color: #d97706;
                background-color: rgba(245, 158, 11, 0.1);
                border-left: 3px solid #f59e0b;
            }
            
            .validation-icon {
                width: 1rem;
                height: 1rem;
                flex-shrink: 0;
            }
            
            .field-validating {
                position: relative;
            }
            
            .field-validating::after {
                content: '';
                position: absolute;
                left: 10px;
                top: 50%;
                transform: translateY(-50%);
                width: 16px;
                height: 16px;
                border: 2px solid #3b82f6;
                border-top: 2px solid transparent;
                border-radius: 50%;
                animation: spin 1s linear infinite;
            }
            
            @keyframes spin {
                0% { transform: translateY(-50%) rotate(0deg); }
                100% { transform: translateY(-50%) rotate(360deg); }
            }
            
            .form-section-valid {
                border-left: 4px solid #10b981;
                background-color: rgba(16, 185, 129, 0.05);
            }
            
            .form-section-invalid {
                border-left: 4px solid #ef4444;
                background-color: rgba(239, 68, 68, 0.05);
            }
            
            .validation-summary {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 1000;
                max-width: 300px;
                padding: 1rem;
                border-radius: 0.5rem;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
                backdrop-filter: blur(10px);
                animation: slideIn 0.3s ease;
            }
            
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Public methods for form validation
    async validateForm(formId) {
        const form = document.getElementById(formId);
        if (!form) return { isValid: false, message: 'النموذج غير موجود' };
        
        const results = [];
        const formFields = Array.from(form.querySelectorAll('input, select, textarea'));
        
        // Show validation summary
        this.showValidationSummary('جاري التحقق من النموذج...', 'info');
        
        for (const field of formFields) {
            if (this.validationRules.has(field.id)) {
                const rules = this.validationRules.get(field.id);
                
                // ALWAYS skip disabled fields - no exceptions
                if (field.disabled) {
                    console.log(`Skipping validation for disabled field: ${field.id}`);
                    continue;
                }
                
                // Skip prescription fields if they're empty and no prescription context is active
                if (rules.conditionalRequired === 'prescription-context' && 
                    !this.isPrescriptionContextActive() && 
                    (!field.value || field.value.trim() === '')) {
                    continue; // Skip validation for empty prescription fields when not adding prescription
                }
                
                this.showValidationLoading(field.id);
                const result = await this.validateField(field.id, field.value);
                results.push({ fieldId: field.id, ...result });
            }
        }
        
        const invalidFields = results.filter(r => !r.isValid);
        const validFields = results.filter(r => r.isValid);
        
        if (invalidFields.length > 0) {
            // Focus on first invalid field
            const firstInvalidField = document.getElementById(invalidFields[0].fieldId);
            if (firstInvalidField) {
                firstInvalidField.focus();
                firstInvalidField.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            
            // Show detailed validation summary
            this.showValidationSummary(
                `❌ يوجد ${invalidFields.length} حقل غير صحيح من أصل ${results.length}`,
                'error',
                {
                    valid: validFields.length,
                    invalid: invalidFields.length,
                    total: results.length,
                    invalidFields: invalidFields.map(f => ({
                        fieldId: f.fieldId,
                        message: f.message
                    }))
                }
            );
            
            return {
                isValid: false,
                message: `يوجد ${invalidFields.length} حقل غير صحيح`,
                invalidFields,
                validFields,
                summary: {
                    valid: validFields.length,
                    invalid: invalidFields.length,
                    total: results.length
                }
            };
        }
        
        // Show success summary
        this.showValidationSummary(
            `✅ جميع الحقول صحيحة (${validFields.length}/${results.length})`,
            'success'
        );
        
        return { 
            isValid: true, 
            message: 'جميع الحقول صحيحة',
            validFields,
            summary: {
                valid: validFields.length,
                invalid: 0,
                total: results.length
            }
        };
    }
    
    showValidationSummary(message, type = 'info', details = null) {
        // Remove existing summary
        const existingSummary = document.querySelector('.validation-summary');
        if (existingSummary) {
            existingSummary.remove();
        }
        
        const summary = document.createElement('div');
        summary.className = 'validation-summary';
        
        let bgColor, textColor, borderColor;
        switch (type) {
            case 'success':
                bgColor = 'rgba(16, 185, 129, 0.9)';
                textColor = '#ffffff';
                borderColor = '#10b981';
                break;
            case 'error':
                bgColor = 'rgba(239, 68, 68, 0.9)';
                textColor = '#ffffff';
                borderColor = '#ef4444';
                break;
            case 'info':
            default:
                bgColor = 'rgba(59, 130, 246, 0.9)';
                textColor = '#ffffff';
                borderColor = '#3b82f6';
                break;
        }
        
        summary.style.backgroundColor = bgColor;
        summary.style.color = textColor;
        summary.style.border = `2px solid ${borderColor}`;
        
        let content = `<div class="font-semibold mb-2">${message}</div>`;
        
        if (details && details.invalidFields) {
            content += `<div class="text-sm opacity-90">`;
            content += `<div class="mb-2">الحقول التي تحتاج إصلاح:</div>`;
            details.invalidFields.slice(0, 3).forEach(field => {
                const fieldName = this.getFieldDisplayName(field.fieldId);
                content += `<div class="mb-1">• ${fieldName}: ${field.message}</div>`;
            });
            if (details.invalidFields.length > 3) {
                content += `<div class="opacity-75">... و ${details.invalidFields.length - 3} حقول أخرى</div>`;
            }
            content += `</div>`;
        }
        
        summary.innerHTML = content;
        document.body.appendChild(summary);
        
        // Auto-hide after delay
        setTimeout(() => {
            if (summary.parentNode) {
                summary.style.animation = 'slideOut 0.3s ease forwards';
                setTimeout(() => summary.remove(), 300);
            }
        }, type === 'error' ? 5000 : 3000);
    }
    
    getFieldDisplayName(fieldId) {
        const displayNames = {
            'child-number': 'رقم الطفل',
            'child-name': 'اسم الطفل',
            'address': 'العنوان',
            'gender': 'الجنس',
            'birth-type': 'نوع الولادة',
            'feeding-type': 'نوع الرضاعة',
            'clinic': 'العيادة',
            'patient-id': 'رقم المريض',
            'visit-type': 'نوع الزيارة',
            'visit-date': 'تاريخ الزيارة',
            'complaint': 'الشكوى',
            'age-value': 'العمر',
            'height': 'الطول',
            'head-circumference': 'محيط الرأس',
            'medicine-name': 'اسم الدواء',
            'dosage': 'الجرعة',
            'dose-count': 'عدد الجرعات',
            'duration': 'مدة العلاج'
        };
        return displayNames[fieldId] || fieldId;
    }
    
    // Special validation for prescription form
    async validatePrescriptionForm() {
        const prescriptionFields = ['medicine-name', 'dosage', 'dose-count', 'duration'];
        const results = [];
        
        for (const fieldId of prescriptionFields) {
            const field = document.getElementById(fieldId);
            if (field) {
                // Force required validation for prescription fields
                const rules = this.validationRules.get(fieldId);
                if (rules) {
                    const tempRules = { ...rules, required: true }; // Temporarily make required
                    const result = await this.applyValidationRules(fieldId, field.value, tempRules);
                    this.updateFieldUI(fieldId, result);
                    results.push({ fieldId, ...result });
                }
            }
        }
        
        const invalidFields = results.filter(r => !r.isValid);
        
        if (invalidFields.length > 0) {
            // Focus on first invalid field
            const firstInvalidField = document.getElementById(invalidFields[0].fieldId);
            if (firstInvalidField) {
                firstInvalidField.focus();
                firstInvalidField.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            
            this.showValidationSummary(
                `❌ يجب ملء جميع حقول الوصفة (${invalidFields.length} حقل مطلوب)`,
                'error'
            );
            
            return {
                isValid: false,
                message: `يجب ملء جميع حقول الوصفة`,
                invalidFields
            };
        }
        
        return { isValid: true, message: 'بيانات الوصفة صحيحة' };
    }
    
    getFieldState(fieldId) {
        return this.fieldStates.get(fieldId) || { isValid: true };
    }
    
    clearAllValidations() {
        this.validationRules.forEach((rules, fieldId) => {
            this.clearFieldValidation(fieldId);
        });
        this.fieldStates.clear();
    }
}

// Initialize validation system
let formValidation;

// Make it globally accessible
window.formValidation = null;

// Initialize validation system safely
function initializeValidationSystem() {
    if (!window.formValidation) {
        try {
            formValidation = new FormValidationSystem();
            window.formValidation = formValidation;
            console.log('Form Validation System ready');
        } catch (error) {
            console.error('Failed to initialize validation system:', error);
        }
    }
}

// Wait for database to be ready
window.addEventListener('databaseReady', () => {
    setTimeout(initializeValidationSystem, 100); // Small delay to ensure everything is ready
});

// Fallback: initialize after DOM is loaded if database is already ready
document.addEventListener('DOMContentLoaded', () => {
    if (window.clinicDB) {
        setTimeout(initializeValidationSystem, 100);
    }
});