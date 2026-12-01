import { Component, OnInit, HostListener } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { ServiceService } from '../service.service';
import {
  FALLBACK_HOSPITAL_DENOMINATIONS,
  HOSPITAL_SERVICES_OPTIONS,
  HOSPITAL_SPECIALIZATION_OPTIONS,
  INDIAN_STATES_AND_DISTRICTS,
  IndianStateOption
} from '../hospital_master_data';

@Component({
  selector: 'app-hospitalregister',
  templateUrl: './hospitalregister.component.html',
  styleUrls: ['./hospitalregister.component.css']
})
export class HospitalregisterComponent implements OnInit {
  hospitalForm!: FormGroup;
  submitted: boolean = false;
  showSpinner: boolean = false;

  denominations: any[] = [...FALLBACK_HOSPITAL_DENOMINATIONS];
  showOtherDenomination: boolean = false;

  serviceOptions: string[] = [...HOSPITAL_SERVICES_OPTIONS];
  selectedServices: string[] = [];
  servicesDropdownOpen: boolean = false;
  serviceSearchText: string = '';

  specializationOptions: string[] = [...HOSPITAL_SPECIALIZATION_OPTIONS];
  selectedSpecializations: string[] = [];
  customSpecializationInput: string = '';

  indianStates: IndianStateOption[] = INDIAN_STATES_AND_DISTRICTS;
  availableDistricts: Array<{ id?: number; name: string }> = [];

  constructor(
    private fb: FormBuilder,
    private service: ServiceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadDenominations();
  }

  initForm(): void {
    this.hospitalForm = this.fb.group({
      owner_name: ['', [Validators.required, Validators.minLength(2)]],
      qualification: ['', [Validators.required]],
      doctor_reg_number: ['', [Validators.required]],
      denomination_id: ['', [Validators.required]],
      denomination_other: [''],
      hospital_name: ['', [Validators.required, Validators.minLength(2)]],
      hospital_reg_number: ['', [Validators.required]],
      services_offered: ['', [Validators.required]],
      specializations: ['', [Validators.required]],
      total_beds: ['', [Validators.required, Validators.min(1), Validators.pattern(/^[1-9][0-9]*$/)]],
      state_name: ['', [Validators.required]],
      district_name: [{ value: '', disabled: true }, [Validators.required]],
      address: ['', [Validators.required, Validators.minLength(5)]]
    });
  }

  get f(): { [key: string]: AbstractControl } {
    return this.hospitalForm.controls;
  }

  loadDenominations(): void {
    this.service.getdenomation().subscribe({
      next: (res: any) => {
        if (res && Array.isArray(res.data) && res.data.length > 0) {
          this.denominations = res.data
            .map((d: any, idx: number) => {
              const label = String(d.denomation_name || d.denomination_name || d.name || '').trim();
              return { id: d.id || idx + 1, denomation_name: label };
            })
            .filter((d: any) => d.denomation_name.length > 0);
        }
      },
      error: () => {
        this.denominations = [...FALLBACK_HOSPITAL_DENOMINATIONS];
      }
    });
  }

  onDenominationChange(): void {
    const selectedId = this.hospitalForm.get('denomination_id')?.value;
    const found = this.denominations.find((d: any) => String(d.id) === String(selectedId));
    const label = found ? String(found.denomation_name || '') : '';
    this.showOtherDenomination = /other|ఇతర/i.test(label) || String(selectedId) === 'other';
    const otherCtrl = this.hospitalForm.get('denomination_other');
    if (this.showOtherDenomination) {
      otherCtrl?.setValidators([Validators.required]);
    } else {
      otherCtrl?.clearValidators();
      otherCtrl?.setValue('');
    }
    otherCtrl?.updateValueAndValidity();
  }

  // Services Multi-Select Dropdown
  toggleServicesDropdown(event: Event): void {
    event.stopPropagation();
    this.servicesDropdownOpen = !this.servicesDropdownOpen;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (target && !target.closest('.services-multiselect-wrapper')) {
      this.servicesDropdownOpen = false;
    }
  }

  get filteredServiceOptions(): string[] {
    const q = (this.serviceSearchText || '').trim().toLowerCase();
    if (!q) return this.serviceOptions;
    return this.serviceOptions.filter(s => s.toLowerCase().includes(q));
  }

  isServiceSelected(srv: string): boolean {
    return this.selectedServices.includes(srv);
  }

  toggleServiceOption(srv: string): void {
    if (this.isServiceSelected(srv)) {
      this.selectedServices = this.selectedServices.filter(item => item !== srv);
    } else {
      this.selectedServices = [...this.selectedServices, srv];
    }
    this.syncServicesControl();
  }

  removeServiceTag(srv: string, event?: Event): void {
    if (event) event.stopPropagation();
    this.selectedServices = this.selectedServices.filter(item => item !== srv);
    this.syncServicesControl();
  }

  syncServicesControl(): void {
    const val = this.selectedServices.join(', ');
    this.hospitalForm.patchValue({ services_offered: val });
    this.hospitalForm.get('services_offered')?.markAsTouched();
    this.hospitalForm.get('services_offered')?.updateValueAndValidity();
  }

  // Specializations Tags & Multi-Select
  isSpecializationSelected(spec: string): boolean {
    return this.selectedSpecializations.includes(spec);
  }

  toggleSpecialization(spec: string): void {
    if (this.isSpecializationSelected(spec)) {
      this.selectedSpecializations = this.selectedSpecializations.filter(s => s !== spec);
    } else {
      this.selectedSpecializations = [...this.selectedSpecializations, spec];
    }
    this.syncSpecializationsControl();
  }

  addCustomSpecialization(event?: Event): void {
    if (event) event.preventDefault();
    const raw = (this.customSpecializationInput || '').trim();
    if (!raw) return;
    const parts = raw.split(',').map(p => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (!this.selectedSpecializations.some(s => s.toLowerCase() === part.toLowerCase())) {
        this.selectedSpecializations = [...this.selectedSpecializations, part];
      }
    }
    this.customSpecializationInput = '';
    this.syncSpecializationsControl();
  }

  removeSpecialization(spec: string): void {
    this.selectedSpecializations = this.selectedSpecializations.filter(s => s !== spec);
    this.syncSpecializationsControl();
  }

  syncSpecializationsControl(): void {
    const val = this.selectedSpecializations.join(', ');
    this.hospitalForm.patchValue({ specializations: val });
    this.hospitalForm.get('specializations')?.markAsTouched();
    this.hospitalForm.get('specializations')?.updateValueAndValidity();
  }

  // Dependent State -> District Dropdown
  onStateChange(): void {
    const selectedStateName = this.hospitalForm.get('state_name')?.value;
    const districtCtrl = this.hospitalForm.get('district_name');
    districtCtrl?.setValue('');
    this.availableDistricts = [];

    if (!selectedStateName) {
      districtCtrl?.disable();
      return;
    }

    const matchedState = this.indianStates.find(s => s.name === selectedStateName);
    if (matchedState) {
      this.availableDistricts = matchedState.districts.map((dName: string) => ({ name: dName }));
      districtCtrl?.enable();

      // For AP (id 1) or TG (id 2), enrich/sync with live RDS districts if available
      if (matchedState.id === 1 || matchedState.id === 2) {
        this.service.getdistrict(matchedState.id).subscribe({
          next: (res: any) => {
            if (res && res.status === 200 && Array.isArray(res.data) && res.data.length > 0) {
              this.availableDistricts = res.data.map((d: any) => ({
                id: d.id,
                name: d.distrct_nm || d.district_name || d.name
              }));
            }
          },
          error: () => {}
        });
      }
    } else {
      districtCtrl?.disable();
    }
  }

  onSubmit(): void {
    this.submitted = true;
    this.syncServicesControl();
    this.syncSpecializationsControl();

    if (this.hospitalForm.invalid) {
      const missing: string[] = [];
      if (this.f['owner_name'].invalid) missing.push('Name of the Owner');
      if (this.f['qualification'].invalid) missing.push('Qualification');
      if (this.f['doctor_reg_number'].invalid) missing.push("Doctor's Registration Number");
      if (this.f['denomination_id'].invalid || this.f['denomination_other'].invalid) missing.push('Christian Denomination');
      if (this.f['hospital_name'].invalid) missing.push('Hospital Name');
      if (this.f['hospital_reg_number'].invalid) missing.push('Hospital Registration Number');
      if (this.f['services_offered'].invalid) missing.push('Services Offered');
      if (this.f['specializations'].invalid) missing.push('Specializations');
      if (this.f['total_beds'].invalid) missing.push('Total Beds Capacity');
      if (this.f['state_name'].invalid) missing.push('State');
      if (this.f['district_name'].invalid) missing.push('District');
      if (this.f['address'].invalid) missing.push('Hospital Address');

      Swal.fire({
        icon: 'warning',
        title: 'దయచేసి వివరాలను సరిచూడండి (Validation Required)',
        text: 'Please complete the required fields: ' + missing.join(', '),
        confirmButtonColor: '#00548F'
      });
      return;
    }

    const raw = this.hospitalForm.getRawValue();
    const matchedDenom = this.denominations.find((d: any) => String(d.id) === String(raw.denomination_id));
    const matchedState = this.indianStates.find(s => s.name === raw.state_name);
    const matchedDist = this.availableDistricts.find(d => d.name === raw.district_name);

    const payload = {
      owner_name: String(raw.owner_name || '').trim(),
      qualification: String(raw.qualification || '').trim(),
      doctor_reg_number: String(raw.doctor_reg_number || '').trim(),
      denomination_id: matchedDenom && !isNaN(Number(matchedDenom.id)) ? Number(matchedDenom.id) : null,
      denomination: matchedDenom ? matchedDenom.denomation_name : String(raw.denomination_other || 'Other').trim(),
      denomination_other: String(raw.denomination_other || '').trim(),
      hospital_name: String(raw.hospital_name || '').trim(),
      hospital_reg_number: String(raw.hospital_reg_number || '').trim(),
      services_offered: this.selectedServices.join(', '),
      specializations: this.selectedSpecializations.join(', '),
      total_beds: Number(raw.total_beds),
      state_id: matchedState ? matchedState.id : null,
      state_name: String(raw.state_name || '').trim(),
      district_id: matchedDist && matchedDist.id ? matchedDist.id : null,
      district_name: String(raw.district_name || '').trim(),
      address: String(raw.address || '').trim()
    };

    this.showSpinner = true;
    this.service.registerHospital(payload).subscribe({
      next: (res: any) => {
        this.showSpinner = false;
        if (res && res.status === 200) {
          const registeredName = payload.hospital_name;
          this.resetFormCompletely();
          Swal.fire({
            icon: 'success',
            title: 'ఆసుపత్రి నమోదు విజయవంతమైంది! 🎉',
            html: `<b>${registeredName}</b> వివరాలు విజయవంతంగా నమోదు చేయబడ్డాయి.<br><small class="text-muted">Your Christian Hospital has been registered and published in the Hospital Services Directory.</small>`,
            showCancelButton: true,
            confirmButtonText: 'ఆసుపత్రుల డైరెక్టరీ చూడండి (View Directory)',
            cancelButtonText: 'మరో ఆసుపత్రి నమోదు చేయండి (Register Another)',
            confirmButtonColor: '#00548F',
            cancelButtonColor: '#0d9488'
          }).then((choice) => {
            if (choice.isConfirmed) {
              this.router.navigate(['/hospitals']);
            }
          });
        } else {
          Swal.fire({
            icon: 'error',
            title: 'నమోదు విఫలమైంది (Registration Failed)',
            text: res?.message || 'Unable to save hospital details. Please check inputs and retry.',
            confirmButtonColor: '#00548F'
          });
        }
      },
      error: (err: any) => {
        this.showSpinner = false;
        console.error('Hospital registration error:', err);
        Swal.fire({
          icon: 'error',
          title: 'సర్వర్ సమస్య (Server Error)',
          text: err?.error?.message || 'Network error while registering hospital. Please try again.',
          confirmButtonColor: '#00548F'
        });
      }
    });
  }

  resetFormCompletely(): void {
    this.submitted = false;
    this.selectedServices = [];
    this.selectedSpecializations = [];
    this.customSpecializationInput = '';
    this.serviceSearchText = '';
    this.servicesDropdownOpen = false;
    this.showOtherDenomination = false;
    this.availableDistricts = [];

    this.hospitalForm.reset({
      owner_name: '',
      qualification: '',
      doctor_reg_number: '',
      denomination_id: '',
      denomination_other: '',
      hospital_name: '',
      hospital_reg_number: '',
      services_offered: '',
      specializations: '',
      total_beds: '',
      state_name: '',
      district_name: '',
      address: ''
    });
    this.hospitalForm.get('denomination_other')?.clearValidators();
    this.hospitalForm.get('denomination_other')?.updateValueAndValidity();
    this.hospitalForm.get('district_name')?.disable();
  }
}
