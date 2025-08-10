/**
 * Service layer for clinic management system
 * Handles business logic and data validation
 */

class ClinicServices {
    constructor(database) {
        this.db = database;
        this.cache = new Map();
        this.cacheTimeout = 60000; // 1 minute cache
    }
    
    // Performance-optimized data loading
    async getAllPatientsOptimized(filters = {}, options = {}) {
        try {
            const { limit = 50, offset = 0, useCache = true } = options;
            
            // Check cache first
            if (useCache && window.performanceManager) {
                const cacheKey = `patients_${JSON.stringify(filters)}_${limit}_${offset}`;
                const cached = window.performanceManager.getCache(cacheKey);
                if (cached) {
                    return { success: true, data: cached, fromCache: true };
                }
            }
            
            const startTime = performance.now();
            let query = this.db.patients.orderBy('createdAt').reverse();
            
            // Apply optimized filters
            if (filters.gender) {
                query = this.db.patients.where('gender').equals(filters.gender);
            }
            
            if (filters.birthType) {
                if (filters.gender) {
                    query = query.filter(patient => patient.birthType === filters.birthType);
                } else {
                    query = this.db.patients.where('birthType').equals(filters.birthType);
                }
            }
            
            if (filters.clinic) {
                query = query.filter(patient => patient.clinic === filters.clinic);
            }
            
            // Apply pagination
            if (offset > 0) query = query.offset(offset);
            if (limit > 0) query = query.limit(limit);
            
            const patients = await query.toArray();
            const duration = performance.now() - startTime;
            
            // Log performance and cache result
            if (window.performanceManager) {
                window.performanceManager.logPerformanceMetric('getAllPatients', {
                    duration,
                    count: patients.length,
                    filters,
                    options
                });
                
                if (useCache) {
                    const cacheKey = `patients_${JSON.stringify(filters)}_${limit}_${offset}`;
                    window.performanceManager.setCache(cacheKey, patients, this.cacheTimeout);
                }
            }
            
            return { success: true, data: patients, duration };
        } catch (error) {
            console.error('Error getting patients:', error);
            return { success: false, error: 'فشل في جلب بيانات المرضى' };
        }
    }
    
    async getVisitsOptimized(patientId, options = {}) {
        try {
            const { limit = 20, useCache = true } = options;
            
            // Check cache first
            if (useCache && window.performanceManager) {
                const cacheKey = `visits_${patientId}_${limit}`;
                const cached = window.performanceManager.getCache(cacheKey);
                if (cached) {
                    return { success: true, data: cached, fromCache: true };
                }
            }
            
            const startTime = performance.now();
            
            // Use optimized compound index query
            const visits = await this.db.visits
                .where('patientId')
                .equals(patientId)
                .reverse()
                .sortBy('visitDate');
            
            const limitedVisits = visits.slice(0, limit);
            const duration = performance.now() - startTime;
            
            // Log performance and cache
            if (window.performanceManager) {
                window.performanceManager.logPerformanceMetric('getVisits', {
                    duration,
                    count: limitedVisits.length,
                    patientId
                });
                
                if (useCache) {
                    const cacheKey = `visits_${patientId}_${limit}`;
                    window.performanceManager.setCache(cacheKey, limitedVisits, this.cacheTimeout);
                }
            }
            
            return { success: true, data: limitedVisits, duration };
        } catch (error) {
            console.error('Error getting visits:', error);
            return { success: false, error: 'فشل في جلب بيانات الزيارات' };
        }
    }

    // Patient services
    async createPatient(formData) {
        try {
            // Extract and validate form data
            const patientData = {
                childNumber: formData.get('childNumber')?.trim(),
                childName: formData.get('childName')?.trim(),
                address: formData.get('address')?.trim(),
                gender: formData.get('gender'),
                birthType: formData.get('birthType'),
                feedingType: formData.get('feedingType'),
                clinic: formData.get('clinic')
            };

            // Additional validation
            if (patientData.childNumber && !/^\d+$/.test(patientData.childNumber)) {
                throw new Error('رقم الطفل يجب أن يحتوي على أرقام فقط');
            }

            if (patientData.childName && patientData.childName.length < 2) {
                throw new Error('اسم الطفل يجب أن يكون أكثر من حرفين');
            }

            return await this.db.addPatient(patientData);
        } catch (error) {
            console.error('Service error creating patient:', error);
            return { success: false, error: error.message };
        }
    }

    async updatePatient(id, formData) {
        try {
            const patientData = {
                childName: formData.get('childName')?.trim(),
                address: formData.get('address')?.trim(),
                gender: formData.get('gender'),
                birthType: formData.get('birthType'),
                feedingType: formData.get('feedingType'),
                clinic: formData.get('clinic')
            };

            // Only include childNumber if it's explicitly provided (for new patients)
            const childNumber = formData.get('childNumber')?.trim();
            if (childNumber) {
                patientData.childNumber = childNumber;
            }

            // Remove empty fields
            Object.keys(patientData).forEach(key => {
                if (patientData[key] === '' || patientData[key] === null || patientData[key] === undefined) {
                    delete patientData[key];
                }
            });

            return await this.db.updatePatient(id, patientData);
        } catch (error) {
            console.error('Service error updating patient:', error);
            return { success: false, error: error.message };
        }
    }

    async deletePatient(id, forceCascade = false) {
        try {
            return await this.db.deletePatient(id, forceCascade);
        } catch (error) {
            console.error('Service error deleting patient:', error);
            return { success: false, error: error.message };
        }
    }

    async searchPatients(query) {
        try {
            return await this.db.searchPatients(query);
        } catch (error) {
            console.error('Service error searching patients:', error);
            return { success: false, error: error.message };
        }
    }

    async getPatientById(id) {
        try {
            return await this.db.getPatient(id);
        } catch (error) {
            console.error('Service error getting patient:', error);
            return { success: false, error: error.message };
        }
    }

    // Visit services
    async createVisit(formData, prescriptions = []) {
        try {
            // Extract visit data
            const childNumber = formData.get('patientId')?.trim();
            const visitData = {
                visitType: formData.get('visitType'),
                visitDate: formData.get('visitDate'),
                complaint: formData.get('complaint')?.trim(),
                ageValue: formData.get('ageValue') ? parseInt(formData.get('ageValue')) : null,
                ageUnit: formData.get('ageUnit'),
                ageValueSecondary: formData.get('ageValueSecondary') ? parseInt(formData.get('ageValueSecondary')) : null,
                ageUnitSecondary: formData.get('ageUnitSecondary'),
                height: formData.get('height') ? parseFloat(formData.get('height')) : null,
                headCircumference: formData.get('headCircumference') ? parseFloat(formData.get('headCircumference')) : null
            };

            // Find patient by childNumber
            const patientResult = await this.db.getPatientByNumber(childNumber);
            if (!patientResult.success || !patientResult.data) {
                throw new Error(`المريض برقم "${childNumber}" غير موجود. تأكد من إدخال رقم الطفل الصحيح.`);
            }

            // Set the actual patient database ID
            visitData.patientId = patientResult.data.id;

            // Validate date
            if (visitData.visitDate) {
                const visitDate = new Date(visitData.visitDate);
                const today = new Date();
                if (visitDate > today) {
                    throw new Error('تاريخ الزيارة لا يمكن أن يكون في المستقبل');
                }
            }

            // Validate measurements
            if (visitData.height && (visitData.height < 30 || visitData.height > 120)) {
                throw new Error('الطول يجب أن يكون بين 30 و 120 سم');
            }

            if (visitData.headCircumference && (visitData.headCircumference < 10 || visitData.headCircumference > 60)) {
                throw new Error('محيط الرأس يجب أن يكون بين 10 و 60 سم');
            }

            // Create visit
            const visitResult = await this.db.addVisit(visitData);
            if (!visitResult.success) {
                return visitResult;
            }

            // Add prescriptions if any
            if (prescriptions.length > 0) {
                for (const prescription of prescriptions) {
                    prescription.visitId = visitResult.id;
                    const prescriptionResult = await this.db.addPrescription(prescription);
                    if (!prescriptionResult.success) {
                        console.warn('Failed to add prescription:', prescriptionResult.error);
                    }
                }
            }

            return { success: true, id: visitResult.id, message: 'تم إضافة الزيارة والوصفات بنجاح' };
        } catch (error) {
            console.error('Service error creating visit:', error);
            return { success: false, error: error.message };
        }
    }

    async updateVisit(id, formData, prescriptions = []) {
        try {
            const visitData = {
                visitType: formData.get('visitType'),
                visitDate: formData.get('visitDate'),
                complaint: formData.get('complaint')?.trim(),
                ageValue: formData.get('ageValue') ? parseInt(formData.get('ageValue')) : null,
                ageUnit: formData.get('ageUnit'),
                ageValueSecondary: formData.get('ageValueSecondary') ? parseInt(formData.get('ageValueSecondary')) : null,
                ageUnitSecondary: formData.get('ageUnitSecondary'),
                height: formData.get('height') ? parseFloat(formData.get('height')) : null,
                headCircumference: formData.get('headCircumference') ? parseFloat(formData.get('headCircumference')) : null
            };

            // Remove empty fields
            Object.keys(visitData).forEach(key => {
                if (visitData[key] === '' || visitData[key] === null || visitData[key] === undefined) {
                    delete visitData[key];
                }
            });

            return await this.db.updateVisit(id, visitData, prescriptions);
        } catch (error) {
            console.error('Service error updating visit:', error);
            return { success: false, error: error.message };
        }
    }

    async deleteVisit(id) {
        try {
            return await this.db.deleteVisit(id);
        } catch (error) {
            console.error('Service error deleting visit:', error);
            return { success: false, error: error.message };
        }
    }

    async getVisitsByPatient(patientId) {
        try {
            return await this.db.getVisitsByPatient(patientId);
        } catch (error) {
            console.error('Service error getting visits by patient:', error);
            return { success: false, error: error.message };
        }
    }

    async getVisitWithPrescriptions(visitId) {
        try {
            const visitResult = await this.db.getVisit(visitId);
            if (!visitResult.success) {
                return visitResult;
            }

            const prescriptionsResult = await this.db.getPrescriptionsByVisit(visitId);
            if (!prescriptionsResult.success) {
                return prescriptionsResult;
            }

            return {
                success: true,
                data: {
                    visit: visitResult.data,
                    prescriptions: prescriptionsResult.data
                }
            };
        } catch (error) {
            console.error('Service error getting visit with prescriptions:', error);
            return { success: false, error: error.message };
        }
    }

    // Prescription services
    async createPrescription(formData) {
        try {
            const prescriptionData = {
                visitId: parseInt(formData.get('visitId')),
                medicineName: formData.get('medicineName')?.trim(),
                dosage: parseFloat(formData.get('dosage')),
                doseCount: parseInt(formData.get('doseCount')),
                duration: parseInt(formData.get('duration')),
                notes: formData.get('notes')?.trim() || ''
            };

            // Validate dosage and counts
            if (prescriptionData.dosage <= 0) {
                throw new Error('الجرعة يجب أن تكون أكبر من صفر');
            }

            if (prescriptionData.doseCount <= 0) {
                throw new Error('عدد الجرعات يجب أن يكون أكبر من صفر');
            }

            if (prescriptionData.duration <= 0) {
                throw new Error('مدة العلاج يجب أن تكون أكبر من صفر');
            }

            return await this.db.addPrescription(prescriptionData);
        } catch (error) {
            console.error('Service error creating prescription:', error);
            return { success: false, error: error.message };
        }
    }

    async updatePrescription(id, formData) {
        try {
            const prescriptionData = {
                medicineName: formData.get('medicineName')?.trim(),
                dosage: formData.get('dosage') ? parseFloat(formData.get('dosage')) : null,
                doseCount: formData.get('doseCount') ? parseInt(formData.get('doseCount')) : null,
                duration: formData.get('duration') ? parseInt(formData.get('duration')) : null,
                notes: formData.get('notes')?.trim()
            };

            // Remove empty fields
            Object.keys(prescriptionData).forEach(key => {
                if (prescriptionData[key] === '' || prescriptionData[key] === null || prescriptionData[key] === undefined) {
                    delete prescriptionData[key];
                }
            });

            return await this.db.updatePrescription(id, prescriptionData);
        } catch (error) {
            console.error('Service error updating prescription:', error);
            return { success: false, error: error.message };
        }
    }

    async deletePrescription(id) {
        try {
            return await this.db.deletePrescription(id);
        } catch (error) {
            console.error('Service error deleting prescription:', error);
            return { success: false, error: error.message };
        }
    }

    async getPrescriptionsByVisit(visitId) {
        try {
            return await this.db.getPrescriptionsByVisit(visitId);
        } catch (error) {
            console.error('Service error getting prescriptions by visit:', error);
            return { success: false, error: error.message };
        }
    }

    // Enhanced search services with intelligent matching
    async performAdvancedSearch(query) {
        try {
            const startTime = performance.now();
            
            const results = {
                patients: [],
                visits: []
            };

            if (!query || query.trim() === '') {
                return { success: true, data: results };
            }

            // Normalize search query for better matching
            const searchTerms = this.normalizeSearchQuery(query);
            
            // Use performance-optimized search if available
            if (window.performanceManager) {
                const cacheKey = `search_${query}`;
                const cached = window.performanceManager.getCache(cacheKey);
                if (cached) {
                    console.log('Search cache hit');
                    return { success: true, data: cached, fromCache: true };
                }
            }

            // Search patients with intelligent matching
            const patientResult = await this.searchPatientsIntelligent(searchTerms);
            if (patientResult.success) {
                results.patients = patientResult.data;
            }

            // Search visits with intelligent matching
            const visitResult = await this.searchVisitsIntelligent(searchTerms);
            if (visitResult.success) {
                results.visits = visitResult.data;
            }

            const duration = performance.now() - startTime;
            
            // Cache results for better performance
            if (window.performanceManager) {
                window.performanceManager.setCache(`search_${query}`, results, 30000); // 30 seconds cache
                window.performanceManager.logPerformanceMetric('advancedSearch', {
                    duration,
                    query,
                    patientCount: results.patients.length,
                    visitCount: results.visits.length
                });
            }

            console.log(`Advanced search completed in ${duration.toFixed(2)}ms`);
            return { success: true, data: results, duration };
        } catch (error) {
            console.error('Error in advanced search:', error);
            return { success: false, error: 'فشل في البحث المتقدم' };
        }
    }
    
    normalizeSearchQuery(query) {
        const normalized = query.trim().toLowerCase();
        
        // Split into terms and clean them
        const terms = normalized.split(/\s+/).filter(term => term.length > 0);
        
        return {
            original: query,
            normalized,
            terms,
            isNumeric: /^\d+$/.test(normalized),
            hasArabic: /[\u0600-\u06FF]/.test(normalized),
            hasEnglish: /[a-zA-Z]/.test(normalized)
        };
    }
    
    async searchPatientsIntelligent(searchTerms) {
        try {
            let patients = [];
            
            // If it's a number, search by child number first (highest priority)
            if (searchTerms.isNumeric) {
                const numberResults = await this.db.patients
                    .where('childNumber')
                    .equals(parseInt(searchTerms.original))
                    .toArray();
                patients.push(...numberResults);
            }
            
            // Search by name (partial matching)
            if (searchTerms.hasArabic || searchTerms.hasEnglish) {
                const nameResults = await this.db.patients
                    .filter(patient => {
                        const name = patient.childName?.toLowerCase() || '';
                        return searchTerms.terms.some(term => name.includes(term));
                    })
                    .toArray();
                
                // Merge without duplicates
                nameResults.forEach(patient => {
                    if (!patients.find(p => p.id === patient.id)) {
                        patients.push(patient);
                    }
                });
            }
            
            // Search by address
            const addressResults = await this.db.patients
                .filter(patient => {
                    const address = patient.address?.toLowerCase() || '';
                    return searchTerms.terms.some(term => address.includes(term));
                })
                .toArray();
            
            // Merge without duplicates
            addressResults.forEach(patient => {
                if (!patients.find(p => p.id === patient.id)) {
                    patients.push(patient);
                }
            });
            
            // Sort by relevance (exact matches first, then partial)
            patients.sort((a, b) => {
                const aScore = this.calculatePatientRelevance(a, searchTerms);
                const bScore = this.calculatePatientRelevance(b, searchTerms);
                return bScore - aScore;
            });
            
            return { success: true, data: patients.slice(0, 20) }; // Limit results
        } catch (error) {
            console.error('Error searching patients:', error);
            return { success: false, error: 'فشل في البحث في المرضى' };
        }
    }
    
    async searchVisitsIntelligent(searchTerms) {
        try {
            const visits = await this.db.visits
                .filter(visit => {
                    const complaint = visit.complaint?.toLowerCase() || '';
                    const visitType = visit.visitType?.toLowerCase() || '';
                    const notes = visit.notes?.toLowerCase() || '';
                    
                    // Check if any search term matches
                    return searchTerms.terms.some(term => 
                        complaint.includes(term) || 
                        visitType.includes(term) || 
                        notes.includes(term)
                    );
                })
                .toArray();
            
            // Sort by relevance and date
            visits.sort((a, b) => {
                const aScore = this.calculateVisitRelevance(a, searchTerms);
                const bScore = this.calculateVisitRelevance(b, searchTerms);
                
                if (aScore !== bScore) {
                    return bScore - aScore;
                }
                
                // Secondary sort by date (newer first)
                return new Date(b.visitDate) - new Date(a.visitDate);
            });
            
            return { success: true, data: visits.slice(0, 15) }; // Limit results
        } catch (error) {
            console.error('Error searching visits:', error);
            return { success: false, error: 'فشل في البحث في الزيارات' };
        }
    }
    
    calculatePatientRelevance(patient, searchTerms) {
        let score = 0;
        
        // Exact child number match (highest score)
        if (searchTerms.isNumeric && patient.childNumber === parseInt(searchTerms.original)) {
            score += 100;
        }
        
        // Name matching
        const name = patient.childName?.toLowerCase() || '';
        searchTerms.terms.forEach(term => {
            if (name === term) score += 50; // Exact match
            else if (name.includes(term)) score += 20; // Partial match
        });
        
        // Address matching
        const address = patient.address?.toLowerCase() || '';
        searchTerms.terms.forEach(term => {
            if (address.includes(term)) score += 10;
        });
        
        return score;
    }
    
    calculateVisitRelevance(visit, searchTerms) {
        let score = 0;
        
        // Complaint matching (highest priority for visits)
        const complaint = visit.complaint?.toLowerCase() || '';
        searchTerms.terms.forEach(term => {
            if (complaint.includes(term)) score += 30;
        });
        
        // Visit type matching
        const visitType = visit.visitType?.toLowerCase() || '';
        searchTerms.terms.forEach(term => {
            if (visitType.includes(term)) score += 20;
        });
        
        // Notes matching
        const notes = visit.notes?.toLowerCase() || '';
        searchTerms.terms.forEach(term => {
            if (notes.includes(term)) score += 10;
        });
        
        // Recent visits get slight boost
        const daysSinceVisit = (Date.now() - new Date(visit.visitDate)) / (1000 * 60 * 60 * 24);
        if (daysSinceVisit < 30) score += 5; // Recent visits
        
        return score;
    }

    // Backup services
    async createBackup() {
        try {
            const backupResult = await this.db.exportData();
            if (!backupResult.success) {
                return backupResult;
            }

            // Add metadata to backup
            const backupWithMetadata = {
                version: '1.0',
                timestamp: new Date().toISOString(),
                recordCount: {
                    patients: backupResult.data.patients?.length || 0,
                    visits: backupResult.data.visits?.length || 0,
                    prescriptions: backupResult.data.prescriptions?.length || 0
                },
                data: backupResult.data
            };
            
            const backupJson = JSON.stringify(backupWithMetadata, null, 2);
            const blob = new Blob([backupJson], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            // Create download link
            const a = document.createElement('a');
            a.href = url;
            a.download = `clinic-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            return { success: true, message: 'تم إنشاء النسخة الاحتياطية بنجاح' };
        } catch (error) {
            console.error('Service error creating backup:', error);
            return { success: false, error: error.message };
        }
    }

    async restoreBackup(file) {
        try {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    try {
                        const backupData = JSON.parse(e.target.result);
                        const result = await this.db.importData(backupData, true);
                        resolve(result);
                    } catch (error) {
                        resolve({ success: false, error: 'ملف النسخة الاحتياطية غير صحيح' });
                    }
                };
                reader.onerror = () => {
                    resolve({ success: false, error: 'فشل في قراءة الملف' });
                };
                reader.readAsText(file);
            });
        } catch (error) {
            console.error('Service error restoring backup:', error);
            return { success: false, error: error.message };
        }
    }

    // Utility services
    async getStatistics() {
        try {
            return await this.db.getStatistics();
        } catch (error) {
            console.error('Service error getting statistics:', error);
            return { success: false, error: error.message };
        }
    }

    formatAge(ageValue, ageUnit, ageValueSecondary, ageUnitSecondary) {
        let ageString = '';
        
        if (ageValue && ageUnit) {
            ageString += `${ageValue} ${ageUnit}`;
        }
        
        if (ageValueSecondary && ageUnitSecondary) {
            ageString += ` ${ageValueSecondary} ${ageUnitSecondary}`;
        }
        
        return ageString || 'غير محدد';
    }

    formatDate(dateString) {
        if (!dateString) return 'غير محدد';
        
        const date = new Date(dateString);
        return date.toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    formatPrescription(prescription) {
        return `${prescription.medicineName} ${prescription.dosage} مل × ${prescription.doseCount} يومياً لمدة ${prescription.duration} أيام`;
    }
}

// Initialize services
let clinicServices;

// Make it globally accessible
window.clinicServices = null;

// Initialize services safely
function initializeClinicServices() {
    if (!window.clinicServices && window.clinicDB) {
        try {
            clinicServices = new ClinicServices(window.clinicDB);
            window.clinicServices = clinicServices;
            console.log('Clinic services initialized successfully');
        } catch (error) {
            console.error('Failed to initialize clinic services:', error);
        }
    }
}

// Wait for database to be ready
window.addEventListener('databaseReady', initializeClinicServices);

// Fallback: initialize after DOM is loaded if database is already ready
document.addEventListener('DOMContentLoaded', () => {
    if (window.clinicDB) {
        initializeClinicServices();
    }
});