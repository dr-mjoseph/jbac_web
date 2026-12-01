import { Component, OnInit } from '@angular/core';
import { ServiceService } from '../service.service';
import {
  HOSPITAL_SERVICES_OPTIONS,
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
  searchTerm: string = '';

  indianStates: IndianStateOption[] = INDIAN_STATES_AND_DISTRICTS;
  availableDistricts: string[] = [];
  serviceOptions: string[] = [...HOSPITAL_SERVICES_OPTIONS];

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

    // Compare English suffix after '-' if bilingual 'తెలుగు-English' is used
    const recParts = rec.split('-').map(p => p.trim()).filter(Boolean);
    const selParts = sel.split('-').map(p => p.trim()).filter(Boolean);
    const recEng = recParts[recParts.length - 1] || rec;
    const selEng = selParts[selParts.length - 1] || sel;
    return recEng.includes(selEng) || selEng.includes(recEng);
  }

  applyFilters(): void {
    const q = (this.searchTerm || '').trim().toLowerCase();
    const srv = (this.selectedService || '').trim().toLowerCase();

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
      if (q) {
        const haystack = [
          h.hospital_name,
          h.owner_name,
          h.specializations,
          h.qualification,
          h.services_offered,
          h.denomination,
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
    this.searchTerm = '';
    this.availableDistricts = [];
    this.applyFilters();
  }
}
