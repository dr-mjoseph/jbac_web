import { Component, OnInit } from '@angular/core';
import { ServiceService } from '../service.service';
import {
  HOSPITAL_SERVICES_OPTIONS,
  HOSPITAL_SPECIALIZATION_OPTIONS,
  INDIAN_STATES_AND_DISTRICTS,
  IndianStateOption
} from '../hospital_master_data';

@Component({
  selector: 'app-hospitals',
  templateUrl: './hospitals.component.html',
  styleUrls: ['./hospitals.component.css']
})
export class HospitalsComponent implements OnInit {
  allHospitals: any[] = [];
  filteredHospitals: any[] = [];
  showSpinner: boolean = false;
  loadError: string = '';

  // Filter controls
  selectedState: string = '';
  selectedDistrict: string = '';
  selectedService: string = '';
  selectedSpecialization: string = '';
  searchTerm: string = '';

  indianStates: IndianStateOption[] = INDIAN_STATES_AND_DISTRICTS;
  availableDistricts: string[] = [];
  serviceOptions: string[] = [...HOSPITAL_SERVICES_OPTIONS];
  specializationOptions: string[] = [...HOSPITAL_SPECIALIZATION_OPTIONS];

  constructor(private service: ServiceService) {}

  ngOnInit(): void {
    this.fetchHospitals();
  }

  fetchHospitals(): void {
    this.showSpinner = true;
    this.loadError = '';
    this.service.getHospitals({}).subscribe({
      next: (res: any) => {
        this.showSpinner = false;
        const rows = (res && Array.isArray(res.data)) ? res.data : (Array.isArray(res) ? res : []);
        this.allHospitals = rows.map((h: any) => ({
          ...h,
          services_list: this.parseTags(h.services_list || h.services_offered),
          specializations_list: this.parseTags(h.specializations_list || h.specializations)
        }));
        // Include any custom specializations saved in DB into dropdown options
        const mergedSpecs = new Set<string>(HOSPITAL_SPECIALIZATION_OPTIONS);
        for (const h of this.allHospitals) {
          for (const sp of (h.specializations_list || [])) {
            if (sp) mergedSpecs.add(sp);
          }
        }
        this.specializationOptions = Array.from(mergedSpecs);
        this.applyFilters();
      },
      error: (err: any) => {
        this.showSpinner = false;
        console.error('Error loading hospitals:', err);
        this.loadError = 'Unable to load hospitals right now. Please try refreshing.';
      }
    });
  }

  parseTags(val: any): string[] {
    if (Array.isArray(val)) {
      return val.map(v => String(v || '').trim()).filter(Boolean);
    }
    if (typeof val === 'string') {
      return val.split(',').map(s => s.trim()).filter(Boolean);
    }
    return [];
  }

  onStateFilterChange(): void {
    this.selectedDistrict = '';
    this.availableDistricts = [];
    if (this.selectedState) {
      const matched = this.indianStates.find(s => s.name === this.selectedState);
      if (matched) {
        this.availableDistricts = [...matched.districts];
        if (matched.id === 1 || matched.id === 2) {
          this.service.getdistrict(matched.id).subscribe({
            next: (res: any) => {
              if (res && res.status === 200 && Array.isArray(res.data) && res.data.length > 0) {
                this.availableDistricts = res.data.map((d: any) => d.distrct_nm || d.district_name || d.name);
              }
            },
            error: () => {}
          });
        }
      }
    }
    this.applyFilters();
  }

  private matchesLocationText(recordVal: string, selectedVal: string): boolean {
    if (!selectedVal) return true;
    const rec = (recordVal || '').toLowerCase().trim();
    const sel = selectedVal.toLowerCase().trim();
    if (!rec) return false;
    if (rec === sel || rec.includes(sel) || sel.includes(rec)) return true;

    const cleanWords = (txt: string) =>
      txt.replace(/[()]/g, ' ').split(/[-,\s]+/).map(w => w.trim()).filter(w => w.length >= 3);
    const recWords = cleanWords(rec);
    const selWords = cleanWords(sel);
    return selWords.some(sw => recWords.some(rw => rw.includes(sw) || sw.includes(rw)));
  }

  applyFilters(): void {
    const q = (this.searchTerm || '').trim().toLowerCase();
    const srv = (this.selectedService || '').trim().toLowerCase();
    const spec = (this.selectedSpecialization || '').trim().toLowerCase();

    this.filteredHospitals = this.allHospitals.filter((h: any) => {
      if (this.selectedState && !this.matchesLocationText(h.state_name || h.state, this.selectedState)) {
        return false;
      }
      if (this.selectedDistrict && !this.matchesLocationText(h.district_name || h.district, this.selectedDistrict)) {
        return false;
      }
      if (srv) {
        const servicesText = (h.services_offered || '').toLowerCase();
        const servicesArr: string[] = Array.isArray(h.services_list) ? h.services_list : [];
        const hasService = servicesText.includes(srv) || servicesArr.some(s => s.toLowerCase().includes(srv));
        if (!hasService) return false;
      }
      if (spec) {
        const specsText = (h.specializations || '').toLowerCase();
        const specsArr: string[] = Array.isArray(h.specializations_list) ? h.specializations_list : [];
        const hasSpec = specsText.includes(spec) || specsArr.some(s => s.toLowerCase().includes(spec));
        if (!hasSpec) return false;
      }
      if (q) {
        const haystack = [
          h.hospital_name,
          h.owner_name,
          h.specializations,
          h.qualification,
          h.services_offered,
          h.denomination,
          h.constituency_name,
          h.mandal_name,
          h.panchayat_name,
          h.district_name,
          h.state_name,
          h.address
        ].filter(Boolean).join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  clearFilters(): void {
    this.selectedState = '';
    this.selectedDistrict = '';
    this.selectedService = '';
    this.selectedSpecialization = '';
    this.searchTerm = '';
    this.availableDistricts = [];
    this.applyFilters();
  }

  formatSubLocation(h: any): string {
    return [h?.panchayat_name, h?.mandal_name, h?.constituency_name].filter((x: any) => !!x).join(', ');
  }
}
