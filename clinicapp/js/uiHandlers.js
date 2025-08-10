/**
 * UI Handlers for clinic management system
 * Connects frontend interactions with backend services
 */

class UIHandlers {
    constructor() {
        console.log('UIHandlers constructor called');
        this.currentPrescriptions = [];
        this.currentEditingPatient = null;
        this.currentEditingVisit = null;
        this.searchTimeout = null;
        this.eventListeners = new Map(); // Track event listeners for cleanup
        console.log('Initial currentPrescriptions:', this.currentPrescriptions);
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Wait for DOM to be fully loaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupEventListeners());
        } else {
            this.setupEventListeners();
        }
    }

    setupEventListeners() {
        // Patient management
        this.setupPatientForm();
        
        // Visit management
        this.setupVisitForm();
        this.setupPrescriptionForm();
        
        // Search functionality
        this.setupSearchForm();
        
        // Backup functionality
        this.setupBackupForms();
        
        // Tab switching
        this.setupTabSwitching();
    }

    // Method to re-setup event listeners when needed
    reSetupEventListeners() {
        console.log('Re-setting up event listeners...');
        this.setupVisitForm();
        this.setupPrescriptionForm();
    }

    setupPatientForm() {
        // Wait for DOM to be ready
        setTimeout(() => {
            const addPatientButton = document.getElementById('patient-action-btn');
            const cancelEditButton = document.getElementById('cancel-edit-btn');
            
            if (addPatientButton) {
                console.log('Patient button found and event listener added');
                // Remove any existing event listeners
                addPatientButton.replaceWith(addPatientButton.cloneNode(true));
                const newButton = document.getElementById('patient-action-btn');
                
                newButton.addEventListener('click', async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Add patient button clicked');
                    await this.handleAddPatient();
                });
            }
            
            if (cancelEditButton) {
                console.log('Cancel edit button found and event listener added');
                cancelEditButton.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Cancel edit button clicked');
                    this.cancelPatientEdit();
                });
            }
        }, 100);
    }
    
    cancelPatientEdit() {
        this.clearPatientForm();
        this.showNotification('تم إلغاء التعديل', 'info');
    }

    setupVisitForm() {
        // Wait for DOM to be ready
        setTimeout(() => {
            const addVisitButton = document.getElementById('add-visit-btn');
            const patientIdInput = document.getElementById('patient-id');
            
            if (addVisitButton) {
                console.log('Visit button found and event listener added');
                // Remove any existing event listeners
                addVisitButton.replaceWith(addVisitButton.cloneNode(true));
                const newButton = document.getElementById('add-visit-btn');
                
                newButton.addEventListener('click', async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Add visit button clicked');
                    await this.handleAddVisit();
                });
            } else {
                console.error('Visit button not found');
            }

            // Add patient validation on blur
            if (patientIdInput) {
                patientIdInput.addEventListener('blur', async (e) => {
                    const childNumber = e.target.value.trim();
                    if (childNumber && window.clinicServices) {
                        try {
                            const result = await window.clinicServices.db.getPatientByNumber(childNumber);
                            if (result.success) {
                                // Patient found - show success indicator
                                e.target.style.borderColor = '#10b981';
                                e.target.style.backgroundColor = '#f0fdf4';
                                
                                // Show patient name if available
                                let existingHint = document.getElementById('patient-hint');
                                if (existingHint) {
                                    existingHint.remove();
                                }
                                
                                const hint = document.createElement('p');
                                hint.id = 'patient-hint';
                                hint.className = 'text-sm text-green-600 mt-1';
                                hint.textContent = `✓ تم العثور على المريض: ${result.data.childName}`;
                                e.target.parentNode.appendChild(hint);
                            } else {
                                // Patient not found - show error indicator
                                e.target.style.borderColor = '#ef4444';
                                e.target.style.backgroundColor = '#fef2f2';
                                
                                let existingHint = document.getElementById('patient-hint');
                                if (existingHint) {
                                    existingHint.remove();
                                }
                                
                                const hint = document.createElement('p');
                                hint.id = 'patient-hint';
                                hint.className = 'text-sm text-red-600 mt-1';
                                hint.textContent = `✗ المريض برقم "${childNumber}" غير موجود`;
                                e.target.parentNode.appendChild(hint);
                            }
                        } catch (error) {
                            console.error('Error validating patient:', error);
                        }
                    } else {
                        // Reset styling
                        e.target.style.borderColor = '';
                        e.target.style.backgroundColor = '';
                        let existingHint = document.getElementById('patient-hint');
                        if (existingHint) {
                            existingHint.remove();
                        }
                    }
                });

                // Reset styling on focus
                patientIdInput.addEventListener('focus', (e) => {
                    e.target.style.borderColor = '';
                    e.target.style.backgroundColor = '';
                });
            }
        }, 100);
    }

    setupPrescriptionForm() {
        console.log('Setting up prescription form...');
        
        const setupButton = () => {
            const prescriptionButton = document.getElementById('add-prescription-btn');
            console.log('Looking for prescription button...', prescriptionButton);
            
            if (prescriptionButton) {
                console.log('Prescription button found');
                
                // Remove existing event listeners by cloning
                const newButton = prescriptionButton.cloneNode(true);
                prescriptionButton.parentNode.replaceChild(newButton, prescriptionButton);
                
                // Add new event listener
                newButton.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Add prescription button clicked');
                    this.handleAddPrescription();
                });
                
                console.log('Prescription button event listener added successfully');
                return true;
            } else {
                console.error('Prescription button not found in DOM');
                return false;
            }
        };

        // Try immediately
        if (setupButton()) {
            return;
        }

        // Try after short delay
        setTimeout(() => {
            if (setupButton()) {
                return;
            }
            
            // Try after longer delay
            setTimeout(() => {
                if (setupButton()) {
                    return;
                }
                
                // Final attempt
                setTimeout(() => {
                    setupButton();
                }, 2000);
            }, 1000);
        }, 500);
    }

    setupSearchForm() {
        const searchQuery = document.getElementById('search-query');
        const clearSearchBtn = document.getElementById('clear-search');
        
        if (searchQuery) {
            // Remove existing listeners
            if (this.eventListeners.has('search-input')) {
                const oldListener = this.eventListeners.get('search-input');
                searchQuery.removeEventListener('input', oldListener);
            }
            
            // Enhanced input handler with smart search integration
            const inputListener = (e) => {
                const value = e.target.value.trim();
                
                // Show/hide clear button
                if (clearSearchBtn) {
                    if (value.length > 0) {
                        clearSearchBtn.classList.remove('hidden');
                    } else {
                        clearSearchBtn.classList.add('hidden');
                    }
                }
                
                // Clear previous timeout
                clearTimeout(this.searchTimeout);
                
                if (value === '') {
                    this.clearSearchResults();
                    return;
                }
                
                // Use smart search if available, fallback to regular search
                this.searchTimeout = setTimeout(() => {
                    if (window.smartSearch) {
                        window.smartSearch.performSmartSearch(value);
                    } else {
                        this.handleSearch(value);
                    }
                }, 150); // Faster response time
            };
            
            searchQuery.addEventListener('input', inputListener);
            this.eventListeners.set('search-input', inputListener);
            
            // Handle Enter key
            searchQuery.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const value = e.target.value.trim();
                    if (value && window.smartSearch) {
                        window.smartSearch.performSmartSearch(value);
                    } else if (value) {
                        this.handleSearch(value);
                    }
                }
            });
        }
        
        // Clear search functionality
        if (clearSearchBtn) {
            clearSearchBtn.addEventListener('click', () => {
                searchQuery.value = '';
                clearSearchBtn.classList.add('hidden');
                this.clearSearchResults();
                if (window.smartSearch) {
                    window.smartSearch.hideSuggestions();
                }
                searchQuery.focus();
            });
        }
        
        // Setup quick filters
        this.setupQuickFilters();
    }
    
    setupQuickFilters() {
        const quickFilters = document.querySelectorAll('.quick-filter');
        
        quickFilters.forEach(filter => {
            filter.addEventListener('click', () => {
                const filterType = filter.dataset.filter;
                this.applyQuickFilter(filterType);
                
                // Visual feedback
                quickFilters.forEach(f => f.classList.remove('bg-blue-100', 'border-blue-400', 'text-blue-700'));
                filter.classList.add('bg-blue-100', 'border-blue-400', 'text-blue-700');
            });
        });
    }
    
    async applyQuickFilter(filterType) {
        try {
            this.showLoading('تطبيق الفلتر...');
            
            let results = [];
            
            switch (filterType) {
                case 'recent':
                    results = await this.getRecentPatients();
                    break;
                case 'male':
                    results = await this.getPatientsByGender('ذكر');
                    break;
                case 'female':
                    results = await this.getPatientsByGender('أنثى');
                    break;
                case 'natural':
                    results = await this.getPatientsByBirthType('طبيعية');
                    break;
                case 'cesarean':
                    results = await this.getPatientsByBirthType('قيصرية');
                    break;
            }
            
            this.displayFilteredResults(results, filterType);
            
        } catch (error) {
            console.error('Error applying filter:', error);
            this.showNotification('حدث خطأ في تطبيق الفلتر', 'error');
        } finally {
            this.hideLoading();
        }
    }
    
    async getRecentPatients() {
        if (window.performanceManager) {
            return await window.performanceManager.loadPatientsOptimized(20, 0);
        } else {
            return await window.clinicDB.patients.orderBy('createdAt').reverse().limit(20).toArray();
        }
    }
    
    async getPatientsByGender(gender) {
        return await window.clinicDB.patients.where('gender').equals(gender).toArray();
    }
    
    async getPatientsByBirthType(birthType) {
        return await window.clinicDB.patients.where('birthType').equals(birthType).toArray();
    }
    
    displayFilteredResults(results, filterType) {
        const resultsContainer = document.getElementById('search-results');
        if (!resultsContainer) return;
        
        const filterNames = {
            recent: 'المرضى الأحدث',
            male: 'المرضى الذكور',
            female: 'المرضى الإناث',
            natural: 'الولادة الطبيعية',
            cesarean: 'الولادة القيصرية'
        };
        
        if (results.length === 0) {
            resultsContainer.innerHTML = `
                <div class="text-center py-12">
                    <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 20.4a7.962 7.962 0 01-5.657-2.109C5.687 17.5 5 16.933 5 16.172V4a2 2 0 012-2h8a2 2 0 012 2v12.172a1.086 1.086 0 01-.293.707z"></path>
                    </svg>
                    <p class="text-gray-500 text-lg font-medium">لا توجد نتائج لـ "${filterNames[filterType]}"</p>
                </div>
            `;
            return;
        }
        
        let html = `
            <div class="mb-6">
                <h3 class="text-lg font-bold text-gray-800 mb-3 flex items-center">
                    <svg class="w-5 h-5 ml-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"></path>
                    </svg>
                    ${filterNames[filterType]} (${results.length})
                </h3>
                <div class="grid gap-3">
        `;
        
        results.forEach(patient => {
            html += this.renderPatientCard(patient);
        });
        
        html += `
                </div>
            </div>
        `;
        
        resultsContainer.innerHTML = html;
        this.attachResultClickHandlers();
    }
    
    renderPatientCard(patient) {
        return `
            <div class="bg-white p-4 rounded-lg border border-gray-200 hover:border-blue-300 transition-all duration-200 cursor-pointer search-result-card card-hover" data-type="patient" data-id="${patient.id}">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <h4 class="font-bold text-lg text-gray-800">${patient.childName}</h4>
                        <p class="text-gray-600 text-sm font-medium">رقم الطفل: ${patient.childNumber}</p>
                        <p class="text-gray-500 text-sm">${patient.address}</p>
                        <div class="flex gap-2 mt-2">
                            <span class="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">
                                ${patient.gender}
                            </span>
                            <span class="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">
                                ${patient.birthType}
                            </span>
                        </div>
                    </div>
                    <div class="text-left">
                        <span class="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-medium">
                            مريض
                        </span>
                        <div class="text-xs text-gray-400 mt-1">
                            ${new Date(patient.createdAt).toLocaleDateString('ar-SA')}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    attachResultClickHandlers() {
        document.querySelectorAll('.search-result-card').forEach(card => {
            card.addEventListener('click', () => {
                const type = card.dataset.type;
                const id = parseInt(card.dataset.id);
                
                if (type === 'patient') {
                    this.openPatientForEdit(id);
                } else if (type === 'visit') {
                    this.openVisitForEdit(id);
                }
            });
        });
    }
    
    async openPatientForEdit(patientId) {
        try {
            const patient = await window.clinicDB.patients.get(patientId);
            if (patient) {
                // Switch to patient management tab
                switchTab('patient-management');
                
                // Load patient for editing
                setTimeout(() => {
                    this.editPatient(patient);
                }, 100);
                
                this.showNotification(`تم فتح بيانات المريض: ${patient.childName}`, 'success');
            }
        } catch (error) {
            console.error('Error opening patient for edit:', error);
            this.showNotification('حدث خطأ في فتح بيانات المريض', 'error');
        }
    }

    setupBackupForms() {
        // Create backup button
        const createBackupBtn = document.querySelector('#backup-tab .bg-blue-600');
        if (createBackupBtn) {
            createBackupBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                await this.handleCreateBackup();
            });
        }

        // Restore backup button
        const restoreBackupBtn = document.querySelector('#backup-tab .bg-green-600');
        if (restoreBackupBtn) {
            restoreBackupBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleRestoreBackup();
            });
        }
    }

    setupTabSwitching() {
        // Tab switching is already handled in the existing code
        // Clear search results when switching to search tab
        const searchTabButton = document.querySelector('button[onclick*="advanced-search"]');
        if (searchTabButton) {
            searchTabButton.addEventListener('click', () => {
                setTimeout(() => this.clearSearchResults(), 100);
            });
        }
    }

    // Patient management handlers
    async handleAddPatient() {
        try {
            if (!window.clinicServices) {
                this.showNotification('النظام غير جاهز، يرجى المحاولة مرة أخرى', 'error');
                return;
            }

            // Special handling for edit mode - skip validation for disabled fields
            if (this.currentEditingPatient) {
                console.log('Edit mode detected - bypassing child number validation');
                
                // Get form data (already excludes child number in edit mode)
                const formData = this.getPatientFormData();
                
                // Basic validation for non-disabled fields only
                const childName = formData.get('childName')?.trim();
                if (!childName || childName.length < 2) {
                    this.showNotification('اسم الطفل يجب أن يكون أكثر من حرفين', 'error');
                    return;
                }
                
                this.showLoading('تحديث المريض...');
                const result = await window.clinicServices.updatePatient(this.currentEditingPatient.id, formData);
                this.hideLoading();
                
                if (result.success) {
                    this.showNotification(`تم تحديث بيانات المريض: ${childName}`, 'success');
                    this.clearPatientForm();
                    this.refreshSearchResults();
                } else {
                    this.showNotification(result.error, 'error');
                }
                return;
            }
            
            // Normal add mode - use full validation
            if (window.formValidation) {
                const validationResult = await window.formValidation.validateForm('patient-management');
                if (!validationResult.isValid) {
                    this.showNotification(validationResult.message, 'error');
                    return;
                }
            }

            const formData = this.getPatientFormData();
            
            // Fallback validation for compatibility
            if (!this.validatePatientForm(formData)) {
                return;
            }

            this.showLoading('إضافة المريض...');
            const result = await window.clinicServices.createPatient(formData);
            this.hideLoading();
            
            if (result.success) {
                this.showNotification(result.message, 'success');
                this.clearPatientForm();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.hideLoading();
            this.showNotification('حدث خطأ غير متوقع', 'error');
            console.error('Error handling patient:', error);
        }
    }

    async handleEditPatient(patientId) {
        try {
            const result = await window.clinicServices.getPatientById(patientId);
            
            if (result.success && result.data) {
                this.currentEditingPatient = result.data;
                this.populatePatientForm(result.data);
                this.switchTab('patient-management');
                this.showNotification('تم تحميل بيانات المريض للتعديل', 'info');
            } else {
                this.showNotification('فشل في تحميل بيانات المريض', 'error');
            }
        } catch (error) {
            this.showNotification('حدث خطأ في تحميل بيانات المريض', 'error');
            console.error('Error loading patient for edit:', error);
        }
    }

    async handleDeletePatient(patientId) {
        try {
            this.showLoading('فحص البيانات المرتبطة...');
            
            // First attempt to delete (will return confirmation info if needed)
            const result = await window.clinicServices.deletePatient(patientId);
            
            this.hideLoading();
            
            if (result.success) {
                this.showNotification(result.message, 'success');
                this.refreshSearchResults();
                return;
            }
            
            // If requires confirmation, show detailed confirmation dialog
            if (result.requiresConfirmation) {
                const confirmMessage = `${result.message}\n\nسيتم حذف:\n• المريض: ${result.patientName}\n• ${result.relatedData.visits} زيارة\n• ${result.relatedData.prescriptions} وصفة طبية\n\nهذا الإجراء لا يمكن التراجع عنه!`;
                
                if (confirm(confirmMessage)) {
                    // User confirmed, perform cascading delete
                    this.showLoading('حذف المريض وجميع البيانات المرتبطة...');
                    
                    const cascadeResult = await window.clinicServices.deletePatient(patientId, true);
                    
                    this.hideLoading();
                    
                    if (cascadeResult.success) {
                        this.showNotification(cascadeResult.message, 'success');
                        this.refreshSearchResults();
                    } else {
                        this.showNotification(cascadeResult.error, 'error');
                    }
                }
                return;
            }
            
            // Regular error
            this.showNotification(result.error, 'error');
            
        } catch (error) {
            this.hideLoading();
            this.showNotification('حدث خطأ في حذف المريض', 'error');
            console.error('Error deleting patient:', error);
        }
    }

    // Visit management handlers
    async handleAddVisit() {
        try {
            // Use new validation system if available, fallback to old system
            if (window.formValidation) {
                const validationResult = await window.formValidation.validateForm('visit-management');
                if (!validationResult.isValid) {
                    this.showNotification(validationResult.message, 'error');
                    return;
                }
            }

            const formData = this.getVisitFormData();
            
            // Fallback validation for compatibility
            if (!this.validateVisitForm(formData)) {
                return;
            }

            // Check if we're editing or adding
            if (this.currentEditingVisit) {
                this.showLoading('تحديث الزيارة...');
                const result = await window.clinicServices.updateVisit(this.currentEditingVisit.id, formData, this.currentPrescriptions);
                this.hideLoading();
                
                if (result.success) {
                    this.showNotification('تم تحديث بيانات الزيارة بنجاح', 'success');
                    this.clearVisitForm();
                    this.currentPrescriptions = [];
                    this.updatePrescriptionsList();
                    this.refreshSearchResults();
                } else {
                    this.showNotification(result.error, 'error');
                }
            } else {
                this.showLoading('إضافة الزيارة...');
                const result = await window.clinicServices.createVisit(formData, this.currentPrescriptions);
                this.hideLoading();
                
                if (result.success) {
                    this.showNotification(result.message, 'success');
                    this.clearVisitForm();
                    this.currentPrescriptions = [];
                    this.updatePrescriptionsList();
                    this.refreshSearchResults();
                } else {
                    this.showNotification(result.error, 'error');
                }
            }
        } catch (error) {
            this.hideLoading();
            this.showNotification('حدث خطأ غير متوقع', 'error');
            console.error('Error handling visit:', error);
        }
    }

    async handleAddPrescription() {
        console.log('handleAddPrescription called');
        
        // Use new validation system if available
        if (window.formValidation) {
            const validationResult = await window.formValidation.validatePrescriptionForm();
            if (!validationResult.isValid) {
                console.log('Prescription validation failed:', validationResult.message);
                return;
            }
        }
        
        const prescriptionData = this.getPrescriptionFormData();
        console.log('Prescription data:', prescriptionData);
        
        // Fallback validation for compatibility
        if (!this.validatePrescriptionForm(prescriptionData)) {
            console.log('Prescription validation failed');
            return;
        }

        this.currentPrescriptions.push(prescriptionData);
        console.log('Current prescriptions:', this.currentPrescriptions);
        this.updatePrescriptionsList();
        this.clearPrescriptionForm();
        this.showNotification('تم إضافة الوصفة الطبية', 'success');
    }

    handleRemovePrescription(index) {
        this.currentPrescriptions.splice(index, 1);
        this.updatePrescriptionsList();
        this.showNotification('تم حذف الوصفة الطبية', 'info');
    }

    async handleEditVisit(visitId) {
        try {
            const result = await window.clinicServices.getVisitWithPrescriptions(visitId);
            
            if (result.success && result.data) {
                this.currentEditingVisit = result.data.visit;
                this.currentPrescriptions = result.data.prescriptions || [];
                this.populateVisitForm(result.data.visit);
                this.updatePrescriptionsList();
                this.switchTab('visit-management');
                
                // Re-setup event listeners after switching tabs
                setTimeout(() => {
                    this.reSetupEventListeners();
                }, 200);
                
                this.showNotification('تم تحميل بيانات الزيارة للتعديل', 'info');
            } else {
                this.showNotification('فشل في تحميل بيانات الزيارة', 'error');
            }
        } catch (error) {
            this.showNotification('حدث خطأ في تحميل بيانات الزيارة', 'error');
            console.error('Error loading visit for edit:', error);
        }
    }

    async handleDeleteVisit(visitId) {
        if (!confirm('هل أنت متأكد من حذف هذه الزيارة؟ سيتم حذف جميع الوصفات المرتبطة بها.')) {
            return;
        }

        try {
            this.showLoading('حذف الزيارة...');
            
            const result = await window.clinicServices.deleteVisit(visitId);
            
            this.hideLoading();
            
            if (result.success) {
                this.showNotification(result.message, 'success');
                this.refreshSearchResults();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.hideLoading();
            this.showNotification('حدث خطأ في حذف الزيارة', 'error');
            console.error('Error deleting visit:', error);
        }
    }

    // Enhanced search handlers with fallback
    async handleSearch(query) {
        try {
            // If query is empty, clear results
            if (!query || query.trim() === '') {
                this.clearSearchResults();
                return;
            }
            
            this.showSearchLoading();
            
            // Try smart search first, fallback to basic search
            let result;
            if (window.smartSearch) {
                result = await window.smartSearch.smartSearch(query);
                if (result && result.results) {
                    this.displaySmartSearchResults(result);
                    return;
                }
            }
            
            // Fallback to basic search
            result = await window.clinicServices.performAdvancedSearch(query);
            
            if (result.success) {
                this.displayBasicSearchResults(result.data, query);
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.showNotification('حدث خطأ في البحث', 'error');
            console.error('Error performing search:', error);
        } finally {
            this.hideSearchLoading();
        }
    }
    
    showSearchLoading() {
        const resultsContainer = document.getElementById('search-results');
        if (resultsContainer) {
            resultsContainer.innerHTML = `
                <div class="text-center py-12">
                    <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                    <p class="text-gray-600 text-lg font-medium">جاري البحث...</p>
                </div>
            `;
        }
    }
    
    hideSearchLoading() {
        // Loading will be replaced by results or cleared
    }
    
    displaySmartSearchResults(searchResult) {
        // This is handled by the smart search system
        console.log(`Smart search completed: ${searchResult.totalResults} results in ${searchResult.searchTime}ms`);
    }
    
    displayBasicSearchResults(data, query) {
        const resultsContainer = document.getElementById('search-results');
        if (!resultsContainer) return;
        
        const { patients = [], visits = [] } = data;
        
        if (patients.length === 0 && visits.length === 0) {
            resultsContainer.innerHTML = `
                <div class="text-center py-12">
                    <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 20.4a7.962 7.962 0 01-5.657-2.109C5.687 17.5 5 16.933 5 16.172V4a2 2 0 012-2h8a2 2 0 012 2v12.172a1.086 1.086 0 01-.293.707z"></path>
                    </svg>
                    <p class="text-gray-500 text-lg font-medium">لا توجد نتائج مطابقة لـ "${query}"</p>
                    <p class="text-gray-400 text-sm mt-2">جرب كلمات مختلفة أو تحقق من الإملاء</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        
        // Display patients
        if (patients.length > 0) {
            html += `
                <div class="mb-6">
                    <h3 class="text-lg font-bold text-gray-800 mb-3 flex items-center">
                        <svg class="w-5 h-5 ml-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                        </svg>
                        المرضى (${patients.length})
                    </h3>
                    <div class="grid gap-3">
            `;
            
            patients.forEach(patient => {
                html += this.renderEnhancedPatientCard(patient, query);
            });
            
            html += `
                    </div>
                </div>
            `;
        }
        
        // Display visits
        if (visits.length > 0) {
            html += `
                <div class="mb-6">
                    <h3 class="text-lg font-bold text-gray-800 mb-3 flex items-center">
                        <svg class="w-5 h-5 ml-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                        </svg>
                        الزيارات (${visits.length})
                    </h3>
                    <div class="grid gap-3">
            `;
            
            visits.forEach(visit => {
                html += this.renderEnhancedVisitCard(visit, query);
            });
            
            html += `
                    </div>
                </div>
            `;
        }
        
        resultsContainer.innerHTML = html;
        this.attachResultClickHandlers();
    }
    
    renderEnhancedPatientCard(patient, query = '') {
        const highlightedName = this.highlightSearchTerm(patient.childName, query);
        const highlightedAddress = this.highlightSearchTerm(patient.address, query);
        
        return `
            <div class="bg-white p-5 rounded-xl border-2 border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all duration-300 cursor-pointer search-result-card card-hover" data-type="patient" data-id="${patient.id}">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <h4 class="font-bold text-xl text-gray-900 mb-2">${highlightedName}</h4>
                        <p class="text-gray-700 text-base font-semibold mb-1">رقم الطفل: <span class="text-blue-600">${patient.childNumber}</span></p>
                        <p class="text-gray-600 text-base mb-3">${highlightedAddress}</p>
                        <div class="flex gap-2 flex-wrap">
                            <span class="inline-block bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full font-bold">
                                ${patient.gender}
                            </span>
                            <span class="inline-block bg-green-100 text-green-800 text-sm px-3 py-1 rounded-full font-bold">
                                ${patient.birthType}
                            </span>
                            <span class="inline-block bg-purple-100 text-purple-800 text-sm px-3 py-1 rounded-full font-bold">
                                ${patient.clinic}
                            </span>
                        </div>
                    </div>
                    <div class="text-left">
                        <span class="inline-block bg-blue-500 text-white text-sm px-3 py-2 rounded-lg font-bold shadow-sm">
                            👤 مريض
                        </span>
                        <div class="text-sm text-gray-500 mt-2 font-medium">
                            ${new Date(patient.createdAt).toLocaleDateString('ar-SA')}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    renderEnhancedVisitCard(visit, query = '') {
        const visitDate = new Date(visit.visitDate).toLocaleDateString('ar-SA');
        const highlightedComplaint = this.highlightSearchTerm(visit.complaint, query);
        
        return `
            <div class="bg-white p-5 rounded-xl border-2 border-gray-200 hover:border-green-400 hover:shadow-lg transition-all duration-300 cursor-pointer search-result-card card-hover" data-type="visit" data-id="${visit.id}">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <h4 class="font-bold text-xl text-gray-900 mb-2">زيارة بتاريخ ${visitDate}</h4>
                        <p class="text-gray-700 text-base font-semibold mb-1">الشكوى: ${highlightedComplaint}</p>
                        <p class="text-gray-600 text-base mb-2">نوع الزيارة: <span class="text-green-600 font-semibold">${visit.visitType}</span></p>
                        ${visit.prescriptions && visit.prescriptions.length > 0 ? 
                            `<p class="text-gray-600 text-base">الأدوية: <span class="text-orange-600 font-semibold">${visit.prescriptions.length} دواء</span></p>` : 
                            '<p class="text-gray-500 text-sm">لا توجد أدوية</p>'
                        }
                    </div>
                    <div class="text-left">
                        <span class="inline-block bg-green-500 text-white text-sm px-3 py-2 rounded-lg font-bold shadow-sm">
                            📋 زيارة
                        </span>
                        <div class="text-sm text-gray-500 mt-2 font-medium">
                            ${visitDate}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    highlightSearchTerm(text, searchTerm) {
        if (!text || !searchTerm) return text || '';
        
        const regex = new RegExp(`(${this.escapeRegex(searchTerm)})`, 'gi');
        return text.replace(regex, '<mark class="bg-yellow-300 px-1 rounded font-bold text-gray-900">$1</mark>');
    }
    
    escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    async loadInitialSearchResults() {
        await this.handleSearch('');
    }

    async refreshSearchResults() {
        const searchInput = document.getElementById('search-query');
        if (searchInput) {
            await this.handleSearch(searchInput.value);
        }
    }

    clearSearchResults() {
        // Clear search input
        const searchInput = document.getElementById('search-query');
        if (searchInput) {
            searchInput.value = '';
        }
        
        // Clear patient results
        const patientResults = document.getElementById('patient-results');
        if (patientResults) {
            patientResults.innerHTML = '<p class="text-gray-500 text-center py-8">أدخل كلمة البحث لعرض النتائج</p>';
        }
        
        // Clear visit results
        const visitResults = document.getElementById('visit-results');
        if (visitResults) {
            visitResults.innerHTML = '<p class="text-gray-500 text-center py-8">أدخل كلمة البحث لعرض النتائج</p>';
        }
    }

    // Backup handlers
    async handleCreateBackup() {
        try {
            this.showLoading('إنشاء النسخة الاحتياطية...');
            
            const result = await window.clinicServices.createBackup();
            
            this.hideLoading();
            
            if (result.success) {
                this.showNotification(result.message, 'success');
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.hideLoading();
            this.showNotification('حدث خطأ في إنشاء النسخة الاحتياطية', 'error');
            console.error('Error creating backup:', error);
        }
    }

    handleRestoreBackup() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (file) {
                await this.processBackupRestore(file);
            }
        };
        input.click();
    }

    async processBackupRestore(file) {
        if (!confirm('هل أنت متأكد من استعادة النسخة الاحتياطية؟ سيتم حذف جميع البيانات الحالية.')) {
            return;
        }

        try {
            this.showLoading('استعادة النسخة الاحتياطية...');
            
            const result = await window.clinicServices.restoreBackup(file);
            
            this.hideLoading();
            
            if (result.success) {
                this.showNotification(result.message, 'success');
                this.refreshSearchResults();
            } else {
                this.showNotification(result.error, 'error');
            }
        } catch (error) {
            this.hideLoading();
            this.showNotification('حدث خطأ في استعادة النسخة الاحتياطية', 'error');
            console.error('Error restoring backup:', error);
        }
    }

    // Form data extraction methods
    getPatientFormData() {
        const formData = new FormData();
        
        // For editing mode, don't include childNumber (it shouldn't change)
        // For new patients, include childNumber
        if (!this.currentEditingPatient) {
            formData.append('childNumber', document.getElementById('child-number')?.value || '');
        }
        
        formData.append('childName', document.getElementById('child-name')?.value || '');
        formData.append('address', document.getElementById('address')?.value || '');
        formData.append('gender', document.getElementById('gender')?.value || '');
        formData.append('birthType', document.getElementById('birth-type')?.value || '');
        formData.append('feedingType', document.getElementById('feeding-type')?.value || '');
        formData.append('clinic', document.getElementById('clinic')?.value || '');
        
        return formData;
    }

    getVisitFormData() {
        const formData = new FormData();
        formData.append('patientId', document.getElementById('patient-id')?.value || '');
        formData.append('visitType', document.getElementById('visit-type')?.value || '');
        formData.append('visitDate', document.getElementById('visit-date')?.value || '');
        formData.append('complaint', document.getElementById('complaint')?.value || '');
        formData.append('ageValue', document.getElementById('age-value')?.value || '');
        formData.append('ageUnit', document.getElementById('age-unit-primary')?.value || '');
        formData.append('ageValueSecondary', document.getElementById('age-value-secondary')?.value || '');
        formData.append('ageUnitSecondary', document.getElementById('age-unit-secondary')?.value || '');
        formData.append('height', document.getElementById('height')?.value || '');
        formData.append('headCircumference', document.getElementById('head-circumference')?.value || '');
        return formData;
    }

    getPrescriptionFormData() {
        return {
            medicineName: document.getElementById('medicine-name')?.value?.trim() || '',
            dosage: parseFloat(document.getElementById('dosage')?.value) || 0,
            doseCount: parseInt(document.getElementById('dose-count')?.value) || 0,
            duration: parseInt(document.getElementById('duration')?.value) || 0,
            notes: document.getElementById('notes')?.value?.trim() || ''
        };
    }

    // Form validation methods
    validatePatientForm(formData) {
        const requiredFields = [
            { key: 'childNumber', name: 'رقم الطفل' },
            { key: 'childName', name: 'اسم الطفل' },
            { key: 'address', name: 'العنوان' },
            { key: 'gender', name: 'الجنس' },
            { key: 'birthType', name: 'نوع الولادة' },
            { key: 'feedingType', name: 'نوع الرضاعة' },
            { key: 'clinic', name: 'العيادة' }
        ];

        for (const field of requiredFields) {
            const value = formData.get(field.key);
            if (!value || value.trim() === '') {
                this.showNotification(`الحقل ${field.name} مطلوب`, 'error');
                return false;
            }
        }

        return true;
    }

    validateVisitForm(formData) {
        const requiredFields = [
            { key: 'patientId', name: 'رقم المريض' },
            { key: 'visitType', name: 'نوع الزيارة' },
            { key: 'visitDate', name: 'تاريخ الزيارة' },
            { key: 'complaint', name: 'الشكوى' }
        ];

        for (const field of requiredFields) {
            const value = formData.get(field.key);
            if (!value || value.trim() === '') {
                this.showNotification(`الحقل ${field.name} مطلوب`, 'error');
                document.getElementById(field.key.replace('patientId', 'patient-id'))?.focus();
                return false;
            }
        }

        // Validate visit date is not in the future
        const visitDate = new Date(formData.get('visitDate'));
        const today = new Date();
        today.setHours(23, 59, 59, 999); // End of today
        
        if (visitDate > today) {
            this.showNotification('تاريخ الزيارة لا يمكن أن يكون في المستقبل', 'error');
            document.getElementById('visit-date')?.focus();
            return false;
        }

        // Validate age values if provided
        const ageValue = formData.get('ageValue');
        if (ageValue && (ageValue < 0 || ageValue > 1000)) {
            this.showNotification('قيمة العمر غير صحيحة', 'error');
            document.getElementById('age-value')?.focus();
            return false;
        }

        return true;
    }

    validatePrescriptionForm(data) {
        // Check medicine name
        if (!data.medicineName || data.medicineName.trim() === '') {
            this.showNotification('اسم الدواء مطلوب', 'error');
            document.getElementById('medicine-name')?.focus();
            return false;
        }

        // Check dosage
        if (!data.dosage || data.dosage <= 0 || data.dosage > 1000) {
            this.showNotification('الجرعة يجب أن تكون بين 0.1 و 1000 مل', 'error');
            document.getElementById('dosage')?.focus();
            return false;
        }

        // Check dose count
        if (!data.doseCount || data.doseCount <= 0 || data.doseCount > 10) {
            this.showNotification('عدد الجرعات يجب أن يكون بين 1 و 10 يومياً', 'error');
            document.getElementById('dose-count')?.focus();
            return false;
        }

        // Check duration
        if (!data.duration || data.duration <= 0 || data.duration > 365) {
            this.showNotification('مدة العلاج يجب أن تكون بين 1 و 365 يوم', 'error');
            document.getElementById('duration')?.focus();
            return false;
        }

        return true;
    }

    // Form population methods
    populatePatientForm(patient) {
        const childNumberField = document.getElementById('child-number');
        const childNameField = document.getElementById('child-name');
        
        // Populate all fields
        childNumberField.value = patient.childNumber || '';
        childNameField.value = patient.childName || '';
        document.getElementById('address').value = patient.address || '';
        document.getElementById('gender').value = patient.gender || '';
        document.getElementById('birth-type').value = patient.birthType || '';
        document.getElementById('feeding-type').value = patient.feedingType || '';
        document.getElementById('clinic').value = patient.clinic || '';
        
        // Disable child number field and add visual indication
        childNumberField.disabled = true;
        childNumberField.readOnly = true; // Extra protection
        childNumberField.classList.add('bg-gray-100', 'cursor-not-allowed', 'opacity-75');
        childNumberField.title = 'رقم الطفل لا يمكن تعديله';
        childNumberField.style.pointerEvents = 'none'; // Prevent any interaction
        
        // Add visual indicator next to the field
        this.addEditModeIndicator(childNumberField);
        
        // Add edit mode notice
        this.addEditModeNotice();
        
        // Focus on the name field instead
        childNameField.focus();
        
        // Update button text and show cancel button
        const actionButton = document.getElementById('patient-action-btn');
        const cancelButton = document.getElementById('cancel-edit-btn');
        
        if (actionButton) {
            actionButton.textContent = '💾 تحديث بيانات المريض';
        }
        
        if (cancelButton) {
            cancelButton.classList.remove('hidden');
        }
        
        // Show edit mode notification
        this.showNotification(`تعديل بيانات المريض: ${patient.childName} (رقم: ${patient.childNumber})`, 'info');
    }
    
    addEditModeIndicator(field) {
        // Remove existing indicator
        const existingIndicator = field.parentNode.querySelector('.edit-mode-indicator');
        if (existingIndicator) {
            existingIndicator.remove();
        }
        
        // Add lock icon indicator
        const indicator = document.createElement('div');
        indicator.className = 'edit-mode-indicator absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400';
        indicator.innerHTML = `
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clip-rule="evenodd"></path>
            </svg>
        `;
        indicator.title = 'هذا الحقل محمي من التعديل';
        
        // Make parent relative if not already
        if (getComputedStyle(field.parentNode).position === 'static') {
            field.parentNode.style.position = 'relative';
        }
        
        field.parentNode.appendChild(indicator);
    }
    
    addEditModeNotice() {
        // Remove existing notice
        const existingNotice = document.querySelector('.edit-mode-notice');
        if (existingNotice) {
            existingNotice.remove();
        }
        
        // Add edit mode notice at the top of the form
        const patientForm = document.getElementById('patient-management');
        const notice = document.createElement('div');
        notice.className = 'edit-mode-notice bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4';
        notice.innerHTML = `
            <div class="flex items-center gap-2 text-blue-800">
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
                </svg>
                <span class="font-semibold">وضع التعديل</span>
            </div>
            <p class="text-blue-700 text-sm mt-1">
                رقم الطفل محمي من التعديل. يمكنك تعديل باقي البيانات فقط.
            </p>
        `;
        
        // Insert at the beginning of the form
        const firstChild = patientForm.querySelector('.space-y-4');
        if (firstChild) {
            firstChild.insertBefore(notice, firstChild.firstChild);
        }
    }

    populateVisitForm(visit) {
        document.getElementById('patient-id').value = visit.patientId || '';
        document.getElementById('visit-type').value = visit.visitType || '';
        document.getElementById('visit-date').value = visit.visitDate || '';
        document.getElementById('complaint').value = visit.complaint || '';
        document.getElementById('age-value').value = visit.ageValue || '';
        document.getElementById('age-unit-primary').value = visit.ageUnit || '';
        document.getElementById('age-value-secondary').value = visit.ageValueSecondary || '';
        document.getElementById('age-unit-secondary').value = visit.ageUnitSecondary || '';
        document.getElementById('height').value = visit.height || '';
        document.getElementById('head-circumference').value = visit.headCircumference || '';
        
        // Update button text
        const button = document.getElementById('add-visit-btn');
        if (button) {
            button.textContent = '💾 تحديث الزيارة مع جميع الوصفات';
        }
    }

    // Form clearing methods
    clearPatientForm() {
        const childNumberField = document.getElementById('child-number');
        
        // Clear all field values
        childNumberField.value = '';
        document.getElementById('child-name').value = '';
        document.getElementById('address').value = '';
        document.getElementById('gender').value = '';
        document.getElementById('birth-type').value = '';
        document.getElementById('feeding-type').value = '';
        document.getElementById('clinic').value = '';
        
        // Re-enable child number field and remove edit mode styling
        childNumberField.disabled = false;
        childNumberField.readOnly = false;
        childNumberField.classList.remove('bg-gray-100', 'cursor-not-allowed', 'opacity-75');
        childNumberField.title = '';
        childNumberField.style.pointerEvents = 'auto';
        
        // Remove edit mode indicator
        const indicator = childNumberField.parentNode.querySelector('.edit-mode-indicator');
        if (indicator) {
            indicator.remove();
        }
        
        // Remove edit mode notice
        const notice = document.querySelector('.edit-mode-notice');
        if (notice) {
            notice.remove();
        }
        
        // Clear current editing state
        this.currentEditingPatient = null;
        
        // Clear validation states if validation system is available
        if (window.formValidation) {
            const patientFields = ['child-number', 'child-name', 'address', 'gender', 'birth-type', 'feeding-type', 'clinic'];
            patientFields.forEach(fieldId => {
                window.formValidation.clearFieldValidation(fieldId);
            });
        }
        
        // Reset button text and hide cancel button
        const actionButton = document.getElementById('patient-action-btn');
        const cancelButton = document.getElementById('cancel-edit-btn');
        
        if (actionButton) {
            actionButton.textContent = '➕ إضافة مريض جديد';
        }
        
        if (cancelButton) {
            cancelButton.classList.add('hidden');
        }
    }

    clearVisitForm() {
        document.getElementById('patient-id').value = '';
        document.getElementById('visit-type').value = '';
        document.getElementById('visit-date').value = '';
        document.getElementById('complaint').value = '';
        document.getElementById('age-value').value = '';
        document.getElementById('age-unit-primary').value = 'يوم';
        document.getElementById('age-value-secondary').value = '';
        document.getElementById('age-unit-secondary').value = 'يوم';
        document.getElementById('height').value = '';
        document.getElementById('head-circumference').value = '';
        this.currentEditingVisit = null;
        this.currentPrescriptions = [];
        
        // Clear validation states if validation system is available
        if (window.formValidation) {
            const visitFields = ['patient-id', 'visit-type', 'visit-date', 'complaint', 'age-value', 'height', 'head-circumference'];
            visitFields.forEach(fieldId => {
                window.formValidation.clearFieldValidation(fieldId);
            });
        }
        
        // Reset button text
        const button = document.getElementById('add-visit-btn');
        if (button) {
            button.textContent = '💾 حفظ الزيارة مع جميع الوصفات';
        }
        
        // Update prescriptions list
        this.updatePrescriptionsList();
        
        // Re-setup event listeners to ensure they work
        setTimeout(() => {
            this.reSetupEventListeners();
        }, 100);
    }

    clearPrescriptionForm() {
        document.getElementById('medicine-name').value = '';
        document.getElementById('dosage').value = '';
        document.getElementById('dose-count').value = '';
        document.getElementById('duration').value = '';
        document.getElementById('notes').value = '';
        
        // Clear validation states if validation system is available
        if (window.formValidation) {
            const prescriptionFields = ['medicine-name', 'dosage', 'dose-count', 'duration'];
            prescriptionFields.forEach(fieldId => {
                window.formValidation.clearFieldValidation(fieldId);
            });
        }
    }

    // UI update methods
    updatePrescriptionsList() {
        const prescriptionsList = document.querySelector('.prescription-list');
        if (!prescriptionsList) return;

        prescriptionsList.innerHTML = '';

        this.currentPrescriptions.forEach((prescription, index) => {
            const prescriptionCard = document.createElement('div');
            prescriptionCard.className = 'bg-gray-50 p-3 rounded-lg border border-gray-200';
            prescriptionCard.innerHTML = `
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <p class="font-medium text-gray-800">${prescription.medicineName}</p>
                        <p class="text-sm text-gray-600">
                            ${prescription.dosage} مل × ${prescription.doseCount} يومياً لمدة ${prescription.duration} أيام
                        </p>
                        ${prescription.notes ? `<p class="text-sm text-gray-500 mt-1">${prescription.notes}</p>` : ''}
                    </div>
                    <button onclick="uiHandlers.handleRemovePrescription(${index})" 
                            class="text-red-500 hover:text-red-700 text-sm font-medium mr-2">
                        حذف
                    </button>
                </div>
            `;
            prescriptionsList.appendChild(prescriptionCard);
        });

        if (this.currentPrescriptions.length === 0) {
            prescriptionsList.innerHTML = '<p class="text-gray-400 text-center py-4 text-sm">لم يتم إضافة أي وصفات بعد</p>';
        }
    }

    async displaySearchResults(results) {
        // Display results with performance monitoring
        this.measurePerformance('Display Patient Results', () => {
            this.displayPatientResults(results.patients || []);
        });
        
        await this.measureAsyncPerformance('Display Visit Results', async () => {
            await this.displayVisitResults(results.visits || []);
        });
    }

    displayPatientResults(patients) {
        const patientResults = document.getElementById('patient-results');
        if (!patientResults) return;

        patientResults.innerHTML = '';

        if (patients.length === 0) {
            patientResults.innerHTML = '<p class="text-gray-500 text-center py-8">لا توجد نتائج</p>';
            return;
        }

        patients.forEach(patient => {
            const patientCard = document.createElement('div');
            patientCard.className = 'bg-white rounded-lg shadow-md p-4 border border-gray-100 card-hover transition duration-200';
            patientCard.innerHTML = `
                <div class="grid grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                        <span class="text-gray-500 text-sm">رقم الطفل:</span>
                        <p class="font-medium">${patient.childNumber}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">اسم الطفل:</span>
                        <p class="font-medium">${patient.childName}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">العنوان:</span>
                        <p class="font-medium">${patient.address}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">الجنس:</span>
                        <p class="font-medium">${patient.gender}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">نوع الولادة:</span>
                        <p class="font-medium">${patient.birthType}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">نوع الرضاعة:</span>
                        <p class="font-medium">${patient.feedingType}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">العيادة:</span>
                        <p class="font-medium">${patient.clinic}</p>
                    </div>
                </div>
                <div class="flex justify-end gap-2 mt-4">
                    <button onclick="uiHandlers.handleEditPatient(${patient.id})" 
                            class="bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-600">
                        تعديل
                    </button>
                    <button onclick="uiHandlers.handleDeletePatient(${patient.id})" 
                            class="bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600">
                        حذف
                    </button>
                </div>
            `;
            patientResults.appendChild(patientCard);
        });
    }

    async displayVisitResults(visits) {
        const visitResults = document.getElementById('visit-results');
        if (!visitResults) return;

        visitResults.innerHTML = '';

        if (visits.length === 0) {
            visitResults.innerHTML = '<p class="text-gray-500 text-center py-8">لا توجد نتائج</p>';
            return;
        }

        // Load all prescriptions in parallel for better performance
        const visitIds = visits.map(visit => visit.id);
        const prescriptionsPromises = visitIds.map(visitId => 
            window.clinicServices.getPrescriptionsByVisit(visitId)
        );
        
        const prescriptionsResults = await Promise.all(prescriptionsPromises);
        
        // Create prescriptions map for O(1) lookup
        const prescriptionsMap = new Map();
        prescriptionsResults.forEach((result, index) => {
            if (result.success && result.data) {
                prescriptionsMap.set(visitIds[index], result.data);
            }
        });

        for (const visit of visits) {
            const visitCard = document.createElement('div');
            visitCard.className = 'bg-white rounded-lg shadow-md p-4 border border-gray-100 card-hover transition duration-200';
            
            const ageString = window.clinicServices.formatAge(visit.ageValue, visit.ageUnit, visit.ageValueSecondary, visit.ageUnitSecondary);
            const dateString = window.clinicServices.formatDate(visit.visitDate);
            
            // Get prescriptions from map
            let prescriptionsHtml = '';
            const prescriptions = prescriptionsMap.get(visit.id);
            if (prescriptions && prescriptions.length > 0) {
                prescriptionsHtml = `
                    <div class="col-span-2 mt-2">
                        <span class="text-gray-500 text-sm">الوصفات الطبية:</span>
                        <div class="bg-gray-50 p-2 rounded mt-1 space-y-1">
                            ${prescriptions.map(prescription => 
                                `<p class="text-sm font-medium">${prescription.medicineName} ${prescription.dosage} مل × ${prescription.doseCount} يومياً لمدة ${prescription.duration} أيام</p>`
                            ).join('')}
                        </div>
                    </div>
                `;
            }
            
            visitCard.innerHTML = `
                <div class="grid grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                        <span class="text-gray-500 text-sm">معرف الزيارة:</span>
                        <p class="font-medium">${visit.visitId || visit.id}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">رقم المريض:</span>
                        <p class="font-medium">${visit.patientId}</p>
                    </div>
                    ${visit.patientName ? `
                    <div>
                        <span class="text-gray-500 text-sm">اسم المريض:</span>
                        <p class="font-medium">${visit.patientName}</p>
                    </div>
                    ` : ''}
                    <div>
                        <span class="text-gray-500 text-sm">نوع الزيارة:</span>
                        <p class="font-medium">${visit.visitType}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">تاريخ الزيارة:</span>
                        <p class="font-medium">${dateString}</p>
                    </div>
                    <div class="col-span-2">
                        <span class="text-gray-500 text-sm">الشكوى:</span>
                        <p class="font-medium">${visit.complaint}</p>
                    </div>
                    <div>
                        <span class="text-gray-500 text-sm">العمر:</span>
                        <p class="font-medium">${ageString}</p>
                    </div>
                    ${visit.height ? `
                    <div>
                        <span class="text-gray-500 text-sm">الطول:</span>
                        <p class="font-medium">${visit.height} سم</p>
                    </div>
                    ` : ''}
                    ${visit.headCircumference ? `
                    <div>
                        <span class="text-gray-500 text-sm">محيط الرأس:</span>
                        <p class="font-medium">${visit.headCircumference} سم</p>
                    </div>
                    ` : ''}
                    ${prescriptionsHtml}
                </div>
                <div class="flex justify-end gap-2 mt-4">
                    <button onclick="uiHandlers.handleEditVisit(${visit.id})" 
                            class="bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-600">
                        تعديل
                    </button>
                    <button onclick="uiHandlers.handleDeleteVisit(${visit.id})" 
                            class="bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600">
                        حذف
                    </button>
                </div>
            `;
            visitResults.appendChild(visitCard);
        }
    }

    // Utility methods
    switchTab(tabId) {
        // Use existing switchTab function
        if (typeof switchTab === 'function') {
            switchTab(tabId);
        }
    }

    showNotification(message, type = 'info') {
        // Remove existing notifications of the same type to prevent spam
        const existingNotifications = document.querySelectorAll('.notification-toast');
        existingNotifications.forEach(notif => {
            if (notif.dataset.type === type) {
                notif.remove();
            }
        });
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification-toast fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm transition-all duration-300 transform translate-x-full`;
        notification.dataset.type = type;
        
        const bgColor = {
            success: 'bg-green-500',
            error: 'bg-red-500',
            warning: 'bg-yellow-500',
            info: 'bg-blue-500'
        }[type] || 'bg-blue-500';
        
        const icon = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        }[type] || 'ℹ';
        
        notification.className += ` ${bgColor} text-white`;
        notification.innerHTML = `
            <div class="flex items-center justify-between">
                <div class="flex items-center">
                    <span class="text-lg mr-2">${icon}</span>
                    <p class="text-sm font-medium">${message}</p>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" class="mr-2 text-white hover:text-gray-200 focus:outline-none">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.classList.remove('translate-x-full');
        }, 100);
        
        // Auto remove after duration based on type
        const duration = type === 'error' ? 7000 : type === 'success' ? 4000 : 5000;
        setTimeout(() => {
            if (notification.parentElement) {
                notification.classList.add('translate-x-full');
                setTimeout(() => {
                    if (notification.parentElement) {
                        notification.remove();
                    }
                }, 300);
            }
        }, duration);
    }

    showLoading(message = 'جاري التحميل...') {
        let loadingElement = document.getElementById('loading-overlay');
        
        if (!loadingElement) {
            loadingElement = document.createElement('div');
            loadingElement.id = 'loading-overlay';
            loadingElement.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
            loadingElement.innerHTML = `
                <div class="bg-white p-6 rounded-lg shadow-lg flex items-center space-x-4">
                    <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p class="text-lg font-medium text-gray-800">${message}</p>
                </div>
            `;
            document.body.appendChild(loadingElement);
        } else {
            loadingElement.querySelector('p').textContent = message;
            loadingElement.classList.remove('hidden');
        }
    }

    hideLoading() {
        const loadingElement = document.getElementById('loading-overlay');
        if (loadingElement) {
            loadingElement.classList.add('hidden');
        }
    }

    // Cleanup method for memory management
    cleanup() {
        // Clear timeouts
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }
        
        // Remove event listeners
        this.eventListeners.forEach((listener, key) => {
            const element = document.getElementById(key.split('-')[0]);
            if (element) {
                element.removeEventListener(key.split('-')[1], listener);
            }
        });
        this.eventListeners.clear();
        
        // Clear arrays
        this.currentPrescriptions = [];
        this.currentEditingPatient = null;
        this.currentEditingVisit = null;
        
        console.log('UIHandlers cleanup completed');
    }

    // Performance monitoring
    measurePerformance(operation, fn) {
        const start = performance.now();
        const result = fn();
        const end = performance.now();
        console.log(`${operation} took ${(end - start).toFixed(2)} milliseconds`);
        return result;
    }

    async measureAsyncPerformance(operation, fn) {
        const start = performance.now();
        const result = await fn();
        const end = performance.now();
        console.log(`${operation} took ${(end - start).toFixed(2)} milliseconds`);
        return result;
    }
}

// Initialize UI handlers
let uiHandlers;

// Make it globally accessible
window.uiHandlers = null;

// Initialize UI handlers safely
function initializeUIHandlers() {
    if (!window.uiHandlers) {
        try {
            uiHandlers = new UIHandlers();
            window.uiHandlers = uiHandlers;
            console.log('UI handlers initialized successfully');
            
            // Add global error handler
            window.addEventListener('error', (event) => {
                console.error('Global error:', event.error);
                if (window.uiHandlers) {
                    window.uiHandlers.showNotification('حدث خطأ غير متوقع في التطبيق', 'error');
                }
            });

            // Add unhandled promise rejection handler
            window.addEventListener('unhandledrejection', (event) => {
                console.error('Unhandled promise rejection:', event.reason);
                if (window.uiHandlers) {
                    window.uiHandlers.showNotification('حدث خطأ في معالجة البيانات', 'error');
                }
                event.preventDefault();
            });
            
        } catch (error) {
            console.error('Failed to initialize UI handlers:', error);
            alert('فشل في تهيئة التطبيق. يرجى إعادة تحميل الصفحة.');
        }
    }
}

// Wait for all systems to be ready
window.addEventListener('databaseReady', () => {
    // Wait a bit for services to initialize
    setTimeout(initializeUIHandlers, 200);
});

// Fallback: initialize after DOM is loaded if database is already ready
document.addEventListener('DOMContentLoaded', () => {
    if (window.clinicDB && window.clinicServices) {
        initializeUIHandlers();
    }
});