import { Component, OnInit, HostListener } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { ServiceService } from '../service.service';
import {
  FALLBACK_HOSPITAL_DENOMINATIONS,
  HOSPITAL_SERVICES_OPTIONS,
  HOSPITAL_SPECIALIZATION_OPTIONS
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
  gettingLocation: boolean = false;

  denominations: any[] = [...FALLBACK_HOSPITAL_DENOMINATIONS];
  showOtherDenomination: boolean = false;

  serviceOptions: string[] = [...HOSPITAL_SERVICES_OPTIONS];
  selectedServices: string[] = [];
  servicesDropdownOpen: boolean = false;
  serviceSearchText: string = '';

  specializationOptions: string[] = [...HOSPITAL_SPECIALIZATION_OPTIONS];
  selectedSpecializations: string[] = [];
  specializationsDropdownOpen: boolean = false;
  specializationSearchText: string = '';
  customSpecializationInput: string = '';

  districts: any[] = [];
  constituency: any[] = [];
  mandals: any[] = [];
  panchayati: any[] = [];

  constructor(
    private fb: FormBuilder,
    private service: ServiceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadDenominations();
    this.loadDistrictsForState('1');
  }

  initForm(): void {
    this.hospitalForm = this.fb.group({
      owner_name: ['', [Validators.required, Validators.minLength(2)]],
      qualification: ['', [Validators.required]],
      doctor_registered: ['YES', [Validators.required]],
      denomination_id: ['', [Validators.required]],
      denomination_other: [''],
      hospital_name: ['', [Validators.required, Validators.minLength(2)]],
      hospital_registered: ['YES', [Validators.required]],
      services_offered: ['', [Validators.required]],
      specializations: ['', [Validators.required]],
      total_beds: ['', [Validators.required, Validators.min(1), Validators.pattern(/^[1-9][0-9]*$/)]],
      state_id: ['1', [Validators.required]],
      district_id: ['', [Validators.required]],
      constituency_id: ['', [Validators.required]],
      location: [''],
      mandal_id: ['', [Validators.required]],
      village_id: ['', [Validators.required]],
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
    if (this.servicesDropdownOpen) {
      this.specializationsDropdownOpen = false;
    }
  }

  // Specializations Multi-Select Dropdown
  toggleSpecializationsDropdown(event: Event): void {
    event.stopPropagation();
    this.specializationsDropdownOpen = !this.specializationsDropdownOpen;
    if (this.specializationsDropdownOpen) {
      this.servicesDropdownOpen = false;
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (target && !target.closest('.services-multiselect-wrapper')) {
      this.servicesDropdownOpen = false;
    }
    if (target && !target.closest('.specializations-multiselect-wrapper')) {
      this.specializationsDropdownOpen = false;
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

  get filteredSpecializationOptions(): string[] {
    const q = (this.specializationSearchText || '').trim().toLowerCase();
    if (!q) return this.specializationOptions;
    return this.specializationOptions.filter(s => s.toLowerCase().includes(q));
  }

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
      if (!this.specializationOptions.some(s => s.toLowerCase() === part.toLowerCase())) {
        this.specializationOptions = [...this.specializationOptions, part];
      }
    }
    this.customSpecializationInput = '';
    this.syncSpecializationsControl();
  }

  removeSpecialization(spec: string, event?: Event): void {
    if (event) event.stopPropagation();
    this.selectedSpecializations = this.selectedSpecializations.filter(s => s !== spec);
    this.syncSpecializationsControl();
  }

  syncSpecializationsControl(): void {
    const val = this.selectedSpecializations.join(', ');
    this.hospitalForm.patchValue({ specializations: val });
    this.hospitalForm.get('specializations')?.markAsTouched();
    this.hospitalForm.get('specializations')?.updateValueAndValidity();
  }

  // Exact addinstitute Cascading Address Handlers
  loadDistrictsForState(stateId: any): void {
    if (!stateId) return;
    this.service.getdistrict(stateId).subscribe({
      next: (res: any) => {
        if (res && res.status == 200) {
          this.districts = res.data || [];
        }
      },
      error: (err: any) => console.error(err)
    });
  }

  onStateChange(event: any): void {
    const stateId = event && event.target ? event.target.value : event;
    this.hospitalForm.patchValue({ district_id: '', constituency_id: '', mandal_id: '', village_id: '' });
    this.districts = [];
    this.constituency = [];
    this.mandals = [];
    this.panchayati = [];
    if (stateId) {
      this.loadDistrictsForState(stateId);
    }
  }

  getconstency(event: any): void {
    const id = event && event.target ? event.target.value : event;
    this.hospitalForm.patchValue({ constituency_id: '', mandal_id: '', village_id: '' });
    this.constituency = [];
    this.mandals = [];
    this.panchayati = [];
    if (!id) return;
    this.service.getconsistencys(id).subscribe({
      next: (res: any) => {
        if (res && res.data) {
          this.constituency = res.data.filter((data: any) => data.dstrct_id == id);
        }
      }
    });
  }

  getmandals(event: any): void {
    const id = event && event.target ? event.target.value : event;
    this.hospitalForm.patchValue({ mandal_id: '', village_id: '' });
    this.mandals = [];
    this.panchayati = [];
    if (!id) return;
    this.service.getmandals(id).subscribe({
      next: (res: any) => {
        if (res && res.status == 200 && res.data) {
          this.mandals = res.data.filter((data: any) => data.const_id == id);
        }
      }
    });
  }

  gepanchayati(event: any): void {
    const id = event && event.target ? event.target.value : event;
    this.hospitalForm.patchValue({ village_id: '' });
    this.panchayati = [];
    if (!id) return;
    this.service.gepanchayatis(id).subscribe({
      next: (res: any) => {
        if (res && res.status == 200 && res.data) {
          this.panchayati = res.data.filter((data: any) => data.mndl_id == id);
        }
      }
    });
  }

  getCurrentLocation(): void {
    if (navigator.geolocation) {
      this.gettingLocation = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const url = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;
          this.hospitalForm.patchValue({ location: url });
          this.gettingLocation = false;
          Swal.fire({
            icon: 'success',
            title: 'ప్రస్తుత లొకేషన్ తీసుకోబడింది',
            text: url,
            timer: 2000,
            showConfirmButton: false
          });
        },
        () => {
          this.gettingLocation = false;
          Swal.fire({
            icon: 'warning',
            title: 'లొకేషన్ పొందలేకపోయాము',
            text: 'దయచేసి బ్రౌజర్‌లో లొకేషన్ అనుమతిని ఇవ్వండి లేదా మాన్యువల్‌గా గూగుల్ మ్యాప్స్ లింక్‌ను నమోదు చేయండి.'
          });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      Swal.fire('Location service is not supported by this browser.');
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
      if (this.f['doctor_registered'].invalid) missing.push('Doctor Registered (YES/NO)');
      if (this.f['denomination_id'].invalid || this.f['denomination_other'].invalid) missing.push('Christian Denomination');
      if (this.f['hospital_name'].invalid) missing.push('Hospital Name');
      if (this.f['hospital_registered'].invalid) missing.push('Hospital Registered (YES/NO)');
      if (this.f['services_offered'].invalid) missing.push('Services Offered');
      if (this.f['specializations'].invalid) missing.push('Specializations');
      if (this.f['total_beds'].invalid) missing.push('Total Beds Capacity');
      if (this.f['state_id'].invalid) missing.push('State');
      if (this.f['district_id'].invalid) missing.push('District');
      if (this.f['constituency_id'].invalid) missing.push('Constituency');
      if (this.f['mandal_id'].invalid) missing.push('Mandal');
      if (this.f['village_id'].invalid) missing.push('Panchayat');
      if (this.f['address'].invalid) missing.push('Address');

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
    const stateLabel = String(raw.state_id) === '2'
      ? 'తెలంగాణ (Telangana - TG)'
      : 'ఆంధ్రప్రదేశ్ (Andhra Pradesh - AP)';
    const matchedDist = this.districts.find((d: any) => String(d.id) === String(raw.district_id));
    const matchedConst = this.constituency.find((c: any) => String(c.id) === String(raw.constituency_id));
    const matchedMandal = this.mandals.find((m: any) => String(m.id) === String(raw.mandal_id));
    const matchedPanchayat = this.panchayati.find((p: any) => String(p.id) === String(raw.village_id));

    const payload = {
      owner_name: String(raw.owner_name || '').trim(),
      qualification: String(raw.qualification || '').trim(),
      doctor_registered: raw.doctor_registered || 'YES',
      denomination_id: matchedDenom && !isNaN(Number(matchedDenom.id)) ? Number(matchedDenom.id) : null,
      denomination: matchedDenom ? matchedDenom.denomation_name : String(raw.denomination_other || 'Other').trim(),
      denomination_other: String(raw.denomination_other || '').trim(),
      hospital_name: String(raw.hospital_name || '').trim(),
      hospital_registered: raw.hospital_registered || 'YES',
      services_offered: this.selectedServices.join(', '),
      specializations: this.selectedSpecializations.join(', '),
      total_beds: Number(raw.total_beds),
      state_id: Number(raw.state_id),
      state_name: stateLabel,
      district_id: Number(raw.district_id),
      district_name: matchedDist ? matchedDist.distrct_nm : '',
      constituency_id: Number(raw.constituency_id),
      constituency_name: matchedConst ? matchedConst.const_nm : '',
      mandal_id: Number(raw.mandal_id),
      mandal_name: matchedMandal ? matchedMandal.mndl_nm : '',
      village_id: Number(raw.village_id),
      panchayat_name: matchedPanchayat ? matchedPanchayat.pnchyt_nm : '',
      location: String(raw.location || '').trim(),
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
    this.specializationSearchText = '';
    this.servicesDropdownOpen = false;
    this.specializationsDropdownOpen = false;
    this.showOtherDenomination = false;
    this.constituency = [];
    this.mandals = [];
    this.panchayati = [];

    this.hospitalForm.reset({
      owner_name: '',
      qualification: '',
      doctor_registered: 'YES',
      denomination_id: '',
      denomination_other: '',
      hospital_name: '',
      hospital_registered: 'YES',
      services_offered: '',
      specializations: '',
      total_beds: '',
      state_id: '1',
      district_id: '',
      constituency_id: '',
      location: '',
      mandal_id: '',
      village_id: '',
      address: ''
    });
    this.hospitalForm.get('denomination_other')?.clearValidators();
    this.hospitalForm.get('denomination_other')?.updateValueAndValidity();
    this.loadDistrictsForState('1');
  }
}
