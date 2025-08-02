import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TableDonnees } from './table-donnees';

describe('TableDonnees', () => {
  let component: TableDonnees;
  let fixture: ComponentFixture<TableDonnees>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableDonnees]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TableDonnees);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
