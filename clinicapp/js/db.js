/**
 * Database configuration and setup using Dexie.js for IndexedDB
 * Offline-first pediatric clinic management system
 */

// Import Dexie from CDN (will be loaded in HTML)
class ClinicDatabase {
    constructor() {
        try {
            this.db = new Dexie('ClinicDatabase');
            this.setupSchema();
            this.openDatabase();
        } catch (error) {
            console.error('Failed to initialize database:', error);
            throw error;
        }
    }

    setupSchema() {
        // Version 1 - Original schema
        this.db.version(1).stores({
            patients: '++id, childNumber, childName, address, gender, birthType, feedingType, clinic, createdAt, updatedAt',
            visits: '++id, visitId, patientId, visitType, visitDate, complaint, ageValue, ageUnit, ageValueSecondary, ageUnitSecondary, height, headCircumference, createdAt, updatedAt',
            prescriptions: '++id, prescriptionId, visitId, medicineName, dosage, doseCount, duration, notes, createdAt, updatedAt'
        });

        // Version 2 - Optimized indexes for better search performance
        this.db.version(2).stores({
            patients: '++id, childNumber, childName, address, gender, birthType, feedingType, clinic, createdAt, updatedAt, [childName+childNumber], [address+childName]',
            visits: '++id, visitId, patientId, visitType, visitDate, complaint, ageValue, ageUnit, ageValueSecondary, ageUnitSecondary, height, headCircumference, createdAt, updatedAt, [patientId+visitDate], [visitDate+visitType]',
            prescriptions: '++id, prescriptionId, visitId, medicineName, dosage, doseCount, duration, notes, createdAt, updatedAt, [visitId+medicineName]'
        });

        // Version 3 - Enhanced indexes for optimal search and relationship performance
        this.db.version(3).stores({
            patients: '++id, childNumber, childName, address, gender, birthType, feedingType, clinic, createdAt, updatedAt, [childName+childNumber], [address+childName], [clinic+childName], [gender+birthType]',
            visits: '++id, visitId, patientId, visitType, visitDate, complaint, ageValue, ageUnit, ageValueSecondary, ageUnitSecondary, height, headCircumference, createdAt, updatedAt, [patientId+visitDate], [visitDate+visitType], [visitType+visitDate], [patientId+visitType]',
            prescriptions: '++id, prescriptionId, visitId, medicineName, dosage, doseCount, duration, notes, createdAt, updatedAt, [visitId+medicineName], [medicineName+dosage], [visitId+createdAt]'
        });

        // Add indexes for better search performance
        this.db.patients.hook('creating', function (primKey, obj, trans) {
            obj.createdAt = new Date();
            obj.updatedAt = new Date();
        });

        this.db.patients.hook('updating', function (modifications, primKey, obj, trans) {
            modifications.updatedAt = new Date();
        });

        this.db.visits.hook('creating', function (primKey, obj, trans) {
            obj.createdAt = new Date();
            obj.updatedAt = new Date();
            // Generate unique visit ID if not provided
            if (!obj.visitId) {
                obj.visitId = 'V' + Date.now() + Math.random().toString(36).substr(2, 5);
            }
        });

        this.db.visits.hook('updating', function (modifications, primKey, obj, trans) {
            modifications.updatedAt = new Date();
        });

        this.db.prescriptions.hook('creating', function (primKey, obj, trans) {
            obj.createdAt = new Date();
            obj.updatedAt = new Date();
            // Generate unique prescription ID if not provided
            if (!obj.prescriptionId) {
                obj.prescriptionId = 'P' + Date.now() + Math.random().toString(36).substr(2, 5);
            }
        });

        this.db.prescriptions.hook('updating', function (modifications, primKey, obj, trans) {
            modifications.updatedAt = new Date();
        });
    }

    async openDatabase() {
        try {
            await this.db.open();
            console.log('Database opened successfully');
            
            // Make database globally available
            window.clinicDB = this;
            
            // Trigger database ready event
            window.dispatchEvent(new CustomEvent('databaseReady', { detail: this.db }));
            
        } catch (error) {
            console.error('Failed to open database:', error);
            
            // Try to delete and recreate database
            try {
                await this.db.delete();
                console.log('Deleted corrupted database, recreating...');
                
                this.db = new Dexie('ClinicDatabase');
                this.setupSchema();
                await this.db.open();
                
                window.clinicDB = this;
                console.log('Database recreated successfully');
                
            } catch (recreateError) {
                console.error('Failed to recreate database:', recreateError);
                throw recreateError;
            }
        }
    }

    // Patient CRUD operations
    async addPatient(patientData) {
        try {
            // Validate required fields
            const requiredFields = ['childNumber', 'childName', 'address', 'gender', 'birthType', 'feedingType', 'clinic'];
            for (const field of requiredFields) {
                if (!patientData[field] || patientData[field].toString().trim() === '') {
                    throw new Error(`الحقل ${this.getFieldNameInArabic(field)} مطلوب`);
                }
            }

            // Validate data types and formats
            if (!/^\d+$/.test(patientData.childNumber.toString())) {
                throw new Error('رقم الطفل يجب أن يحتوي على أرقام فقط');
            }

            if (patientData.childName.length < 2 || patientData.childName.length > 100) {
                throw new Error('اسم الطفل يجب أن يكون بين 2 و 100 حرف');
            }

            // Check if child number already exists
            const existingPatient = await this.db.patients.where('childNumber').equals(patientData.childNumber).first();
            if (existingPatient) {
                throw new Error('رقم الطفل موجود بالفعل');
            }

            const id = await this.db.patients.add(patientData);
            return { success: true, id, message: 'تم إضافة المريض بنجاح' };
        } catch (error) {
            console.error('Error adding patient:', error);
            return { success: false, error: error.message };
        }
    }

    async updatePatient(id, patientData) {
        try {
            // Check if patient exists
            const existingPatient = await this.db.patients.get(id);
            if (!existingPatient) {
                throw new Error('المريض غير موجود');
            }

            // Check if child number is being changed and if it conflicts
            if (patientData.childNumber && patientData.childNumber !== existingPatient.childNumber) {
                const conflictingPatient = await this.db.patients.where('childNumber').equals(patientData.childNumber).first();
                if (conflictingPatient && conflictingPatient.id !== id) {
                    throw new Error('رقم الطفل موجود بالفعل');
                }
            }

            await this.db.patients.update(id, patientData);
            return { success: true, message: 'تم تحديث بيانات المريض بنجاح' };
        } catch (error) {
            console.error('Error updating patient:', error);
            return { success: false, error: error.message };
        }
    }

    async deletePatient(id, forceCascade = false) {
        try {
            // Get patient data first for confirmation message
            const patient = await this.db.patients.get(id);
            if (!patient) {
                throw new Error('المريض غير موجود');
            }

            // Get all visits for this patient
            const visits = await this.db.visits.where('patientId').equals(id).toArray();
            
            if (visits.length > 0 && !forceCascade) {
                // Return information about related records for user confirmation
                const visitCount = visits.length;
                let prescriptionCount = 0;
                
                // Count prescriptions across all visits
                for (const visit of visits) {
                    const prescriptions = await this.db.prescriptions.where('visitId').equals(visit.id).toArray();
                    prescriptionCount += prescriptions.length;
                }
                
                return { 
                    success: false, 
                    requiresConfirmation: true,
                    patientName: patient.childName,
                    relatedData: {
                        visits: visitCount,
                        prescriptions: prescriptionCount
                    },
                    message: `المريض "${patient.childName}" له ${visitCount} زيارة و ${prescriptionCount} وصفة طبية. هل تريد حذف جميع البيانات المرتبطة؟`
                };
            }

            // Perform cascading delete using transaction for data integrity
            await this.db.transaction('rw', this.db.patients, this.db.visits, this.db.prescriptions, async () => {
                // Delete all prescriptions for all visits of this patient
                for (const visit of visits) {
                    await this.db.prescriptions.where('visitId').equals(visit.id).delete();
                }
                
                // Delete all visits for this patient
                await this.db.visits.where('patientId').equals(id).delete();
                
                // Finally delete the patient
                await this.db.patients.delete(id);
            });

            const deletedCount = {
                visits: visits.length,
                prescriptions: 0
            };

            // Count deleted prescriptions
            for (const visit of visits) {
                const prescriptions = await this.db.prescriptions.where('visitId').equals(visit.id).toArray();
                deletedCount.prescriptions += prescriptions.length;
            }

            return { 
                success: true, 
                message: `تم حذف المريض "${patient.childName}" مع ${deletedCount.visits} زيارة و ${deletedCount.prescriptions} وصفة طبية بنجاح`,
                deletedData: deletedCount
            };
        } catch (error) {
            console.error('Error deleting patient:', error);
            return { success: false, error: error.message };
        }
    }

    async getPatient(id) {
        try {
            const patient = await this.db.patients.get(id);
            return { success: true, data: patient };
        } catch (error) {
            console.error('Error getting patient:', error);
            return { success: false, error: error.message };
        }
    }

    async getPatientByNumber(childNumber) {
        try {
            if (!childNumber || childNumber.toString().trim() === '') {
                return { success: false, error: 'رقم الطفل مطلوب' };
            }

            const patient = await this.db.patients.where('childNumber').equals(childNumber.toString().trim()).first();
            if (!patient) {
                return { success: false, error: `المريض برقم "${childNumber}" غير موجود` };
            }
            return { success: true, data: patient };
        } catch (error) {
            console.error('Error getting patient by number:', error);
            return { success: false, error: error.message };
        }
    }

    async searchPatients(query) {
        try {
            if (!query || query.trim() === '') {
                return { success: true, data: [] };
            }

            const searchTerm = query.trim().toLowerCase();
            const results = new Set(); // Use Set to avoid duplicates
            
            // Strategy 1: Exact childNumber match (fastest)
            if (/^\d+$/.test(searchTerm)) {
                const exactMatch = await this.db.patients.where('childNumber').equals(searchTerm).toArray();
                exactMatch.forEach(patient => results.add(patient));
            }
            
            // Strategy 2: Use compound indexes for efficient searching
            try {
                // Search by childName using index
                const nameMatches = await this.db.patients
                    .where('childName')
                    .startsWithIgnoreCase(searchTerm)
                    .toArray();
                nameMatches.forEach(patient => results.add(patient));
                
                // Search by address using index  
                const addressMatches = await this.db.patients
                    .where('address')
                    .startsWithIgnoreCase(searchTerm)
                    .toArray();
                addressMatches.forEach(patient => results.add(patient));
                
            } catch (indexError) {
                // Fallback to filter if indexes fail
                console.warn('Index search failed, using filter fallback:', indexError);
            }
            
            // Strategy 3: Fallback comprehensive search for partial matches
            const partialMatches = await this.db.patients.filter(patient => {
                // Skip if already found in exact matches
                if (Array.from(results).some(r => r.id === patient.id)) {
                    return false;
                }
                
                return (patient.childName && patient.childName.toLowerCase().includes(searchTerm)) ||
                       (patient.childNumber && patient.childNumber.toString().includes(searchTerm)) ||
                       (patient.address && patient.address.toLowerCase().includes(searchTerm)) ||
                       (patient.clinic && patient.clinic.toLowerCase().includes(searchTerm));
            }).toArray();
            
            partialMatches.forEach(patient => results.add(patient));
            
            // Convert Set back to Array and sort by relevance
            const finalResults = Array.from(results).sort((a, b) => {
                // Prioritize exact childNumber matches
                if (a.childNumber === searchTerm) return -1;
                if (b.childNumber === searchTerm) return 1;
                
                // Then prioritize name matches
                const aNameMatch = a.childName && a.childName.toLowerCase().startsWith(searchTerm);
                const bNameMatch = b.childName && b.childName.toLowerCase().startsWith(searchTerm);
                if (aNameMatch && !bNameMatch) return -1;
                if (!aNameMatch && bNameMatch) return 1;
                
                // Finally sort by creation date (newest first)
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

            return { success: true, data: finalResults };
        } catch (error) {
            console.error('Error searching patients:', error);
            return { success: false, error: error.message };
        }
    }

    // Visit CRUD operations
    async addVisit(visitData) {
        try {
            // Validate required fields
            const requiredFields = ['patientId', 'visitType', 'visitDate', 'complaint'];
            for (const field of requiredFields) {
                if (!visitData[field] || visitData[field].toString().trim() === '') {
                    throw new Error(`الحقل ${this.getFieldNameInArabic(field)} مطلوب`);
                }
            }

            // Check if patient exists
            const patient = await this.db.patients.get(visitData.patientId);
            if (!patient) {
                throw new Error('المريض غير موجود');
            }

            const id = await this.db.visits.add(visitData);
            return { success: true, id, message: 'تم إضافة الزيارة بنجاح' };
        } catch (error) {
            console.error('Error adding visit:', error);
            return { success: false, error: error.message };
        }
    }

    async updateVisit(id, visitData, prescriptions = []) {
        try {
            const existingVisit = await this.db.visits.get(id);
            if (!existingVisit) {
                throw new Error('الزيارة غير موجودة');
            }

            // Update visit data
            await this.db.visits.update(id, visitData);
            
            // Delete existing prescriptions for this visit
            await this.db.prescriptions.where('visitId').equals(id).delete();
            
            // Add new prescriptions
            if (prescriptions && prescriptions.length > 0) {
                const prescriptionPromises = prescriptions.map(prescription => 
                    this.db.prescriptions.add({
                        ...prescription,
                        visitId: id,
                        createdAt: new Date()
                    })
                );
                await Promise.all(prescriptionPromises);
            }
            
            return { success: true, message: 'تم تحديث بيانات الزيارة والوصفات بنجاح' };
        } catch (error) {
            console.error('Error updating visit:', error);
            return { success: false, error: error.message };
        }
    }

    async deleteVisit(id) {
        try {
            // Delete associated prescriptions first
            await this.db.prescriptions.where('visitId').equals(id).delete();
            await this.db.visits.delete(id);
            return { success: true, message: 'تم حذف الزيارة بنجاح' };
        } catch (error) {
            console.error('Error deleting visit:', error);
            return { success: false, error: error.message };
        }
    }

    async getVisit(id) {
        try {
            const visit = await this.db.visits.get(id);
            return { success: true, data: visit };
        } catch (error) {
            console.error('Error getting visit:', error);
            return { success: false, error: error.message };
        }
    }

    async getVisitsByPatient(patientId) {
        try {
            const visits = await this.db.visits.where('patientId').equals(patientId).orderBy('visitDate').reverse().toArray();
            return { success: true, data: visits };
        } catch (error) {
            console.error('Error getting visits by patient:', error);
            return { success: false, error: error.message };
        }
    }

    // Prescription CRUD operations
    async addPrescription(prescriptionData) {
        try {
            // Validate required fields
            const requiredFields = ['visitId', 'medicineName', 'dosage', 'doseCount', 'duration'];
            for (const field of requiredFields) {
                if (!prescriptionData[field] || prescriptionData[field].toString().trim() === '') {
                    throw new Error(`الحقل ${this.getFieldNameInArabic(field)} مطلوب`);
                }
            }

            // Check if visit exists
            const visit = await this.db.visits.get(prescriptionData.visitId);
            if (!visit) {
                throw new Error('الزيارة غير موجودة');
            }

            const id = await this.db.prescriptions.add(prescriptionData);
            return { success: true, id, message: 'تم إضافة الوصفة الطبية بنجاح' };
        } catch (error) {
            console.error('Error adding prescription:', error);
            return { success: false, error: error.message };
        }
    }

    async updatePrescription(id, prescriptionData) {
        try {
            const existingPrescription = await this.db.prescriptions.get(id);
            if (!existingPrescription) {
                throw new Error('الوصفة الطبية غير موجودة');
            }

            await this.db.prescriptions.update(id, prescriptionData);
            return { success: true, message: 'تم تحديث الوصفة الطبية بنجاح' };
        } catch (error) {
            console.error('Error updating prescription:', error);
            return { success: false, error: error.message };
        }
    }

    async deletePrescription(id) {
        try {
            await this.db.prescriptions.delete(id);
            return { success: true, message: 'تم حذف الوصفة الطبية بنجاح' };
        } catch (error) {
            console.error('Error deleting prescription:', error);
            return { success: false, error: error.message };
        }
    }

    async getPrescriptionsByVisit(visitId) {
        try {
            const prescriptions = await this.db.prescriptions.where('visitId').equals(visitId).toArray();
            return { success: true, data: prescriptions };
        } catch (error) {
            console.error('Error getting prescriptions by visit:', error);
            return { success: false, error: error.message };
        }
    }

    // Backup and restore operations
    async exportData() {
        try {
            const patients = await this.db.patients.toArray();
            const visits = await this.db.visits.toArray();
            const prescriptions = await this.db.prescriptions.toArray();

            const backupData = {
                version: '1.0',
                timestamp: new Date().toISOString(),
                data: {
                    patients,
                    visits,
                    prescriptions
                }
            };

            return { success: true, data: backupData };
        } catch (error) {
            console.error('Error exporting data:', error);
            return { success: false, error: error.message };
        }
    }

    async importData(backupData, clearExisting = false) {
        try {
            if (!backupData || !backupData.data) {
                throw new Error('بيانات النسخة الاحتياطية غير صحيحة');
            }

            if (clearExisting) {
                await this.db.transaction('rw', this.db.patients, this.db.visits, this.db.prescriptions, async () => {
                    await this.db.patients.clear();
                    await this.db.visits.clear();
                    await this.db.prescriptions.clear();
                });
            }

            await this.db.transaction('rw', this.db.patients, this.db.visits, this.db.prescriptions, async () => {
                if (backupData.data.patients) {
                    await this.db.patients.bulkAdd(backupData.data.patients);
                }
                if (backupData.data.visits) {
                    await this.db.visits.bulkAdd(backupData.data.visits);
                }
                if (backupData.data.prescriptions) {
                    await this.db.prescriptions.bulkAdd(backupData.data.prescriptions);
                }
            });

            return { success: true, message: 'تم استعادة النسخة الاحتياطية بنجاح' };
        } catch (error) {
            console.error('Error importing data:', error);
            return { success: false, error: error.message };
        }
    }

    // Utility methods
    getFieldNameInArabic(fieldName) {
        const fieldNames = {
            childNumber: 'رقم الطفل',
            childName: 'اسم الطفل',
            address: 'العنوان',
            gender: 'الجنس',
            birthType: 'نوع الولادة',
            feedingType: 'نوع الرضاعة',
            clinic: 'العيادة',
            patientId: 'رقم المريض',
            visitType: 'نوع الزيارة',
            visitDate: 'تاريخ الزيارة',
            complaint: 'الشكوى',
            visitId: 'معرف الزيارة',
            medicineName: 'اسم الدواء',
            dosage: 'الجرعة',
            doseCount: 'عدد الجرعات',
            duration: 'مدة العلاج'
        };
        return fieldNames[fieldName] || fieldName;
    }

    async getStatistics() {
        try {
            const patientCount = await this.db.patients.count();
            const visitCount = await this.db.visits.count();
            const prescriptionCount = await this.db.prescriptions.count();

            return {
                success: true,
                data: {
                    patients: patientCount,
                    visits: visitCount,
                    prescriptions: prescriptionCount
                }
            };
        } catch (error) {
            console.error('Error getting statistics:', error);
            return { success: false, error: error.message };
        }
    }
}

// Initialize database instance safely
let clinicDB;

// Initialize database when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    if (!window.clinicDB) {
        try {
            console.log('Initializing clinic database...');
            
            // Check if Dexie is loaded
            if (typeof Dexie === 'undefined') {
                console.error('Dexie library not loaded');
                throw new Error('Dexie library not loaded');
            }
            
            clinicDB = new ClinicDatabase();
            console.log('Clinic database initialized successfully');
        } catch (error) {
            console.error('Failed to initialize database:', error);
            
            // Show user-friendly error
            setTimeout(() => {
                if (window.notificationSystem) {
                    window.notificationSystem.error('فشل في تهيئة قاعدة البيانات - يرجى إعادة تحميل الصفحة', {
                        persistent: true
                    });
                } else {
                    alert('فشل في تهيئة قاعدة البيانات - يرجى إعادة تحميل الصفحة');
                }
            }, 2000);
        }
    }
});