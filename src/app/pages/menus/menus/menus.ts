import { Component, OnInit, Signal, signal } from '@angular/core';
import { PageHeader } from '../../../components/page-header/page-header';
import { MatIconModule } from '@angular/material/icon';
import { GroqService } from '../../../Services/groq.service';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MenuWeek } from '../../../Models/Entities/MenuWeek';
import { GroqApiError } from '../../../Models/Entities/GroqApiError';
import { MenuWeekService } from '../../../Services/menuWeek.service';
import { ToastrService } from 'ngx-toastr';
import { GroqMenuIdea } from '../../../Models/Entities/GroqMenuIdea';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import moment from 'moment';

@Component({
    selector: 'app-menus',
    imports: [PageHeader, MatIconModule, MatButtonModule, MatProgressSpinnerModule,  ReactiveFormsModule,  MatSelectModule,  MatFormFieldModule,
        MatInputModule,],
    templateUrl: './menus.html',
    styleUrl: './menus.scss',
})
export class Menus implements OnInit{
    protected hasLoading = signal<boolean>(false);
    protected groqMenuIdea = signal<GroqMenuIdea | undefined>(undefined);
    private availableBaseDays: {key: number, value: string}[] = [];
    protected availableDays = signal<string[][]>([]);
    protected isEditable = signal<boolean>(false);

    protected menusWeek: Signal<MenuWeek[]>;

    menuIdeaFormGroup!: FormGroup;
    menusFormGroup!: FormGroup;

    get formArrayRecipes() {
        return this.menuIdeaFormGroup.get('recipes') as FormArray;
    }

    get formArrayMenus() {
        return this.menusFormGroup.get('menus') as FormArray;
    }

    getFormArrayMenuDay(index: number) {
        return this.formArrayMenus.at(index).get("menuDay") as FormArray;
    }

    constructor(
        private groqService: GroqService, 
        private menuWeekService: MenuWeekService, 
        private formBuilder: FormBuilder,
        private toastService: ToastrService)
    {      
        this.menusWeek = this.menuWeekService.menusWeek;  

        this.createMenuIdeaForm();
        this.createMenusForm();  
    }

    async ngOnInit() {
        // on recherche les 2 dernières semaine de menu
        this.menuWeekService.setMenusWeek(await this.menuWeekService.getLast());
        const lastMenusWeek = await this.menuWeekService.getLast();
        //const countRecipe = lastMenusWeek.map((menuPrev) => menuPrev.menuDays.length).reduce((acc, val) => acc + val);

        // construire le formulaire, 14 ligne

        // remplir les controls avec ce qu'ona récupérer de la base

        // un mode édition pour éditer les menus

        // on peut enregister des menus, ce qui va créer 2 nouvelles entrées pour les futurs emaine.0 l'e,regidtemen,r odit etre complet

        // un boutton pour modifier les derniers menus
    }

    private createMenuIdeaForm() {       
        this.menuIdeaFormGroup = this.formBuilder.group({
            recipes: this.formBuilder.array([]),
        });  
    }

    private createMenusForm() {       
        this.menusFormGroup = this.formBuilder.group({
            menus: this.formBuilder.array([]),
        }); 
        
        for(let j = 0; j <= 1; j++){ // formulaire de la semaine
            let dateWeek = moment().isoWeek() + j;
            let totalWeek = moment().isoWeeksInYear();
            let year = dateWeek > totalWeek ? moment().add(1,'year').format('YYYY'): moment().format('YYYY');

            dateWeek = dateWeek > totalWeek ? 1 : dateWeek;

            
            this.formArrayMenus.push(this.formBuilder.group({ 
                year: [year, Validators.required], 
                dateWeek: [dateWeek, Validators.required],
                menuDay: this.formBuilder.array([]), 
            }));

            for(let i = 1; i <= 7; i++){ // formulaire des jours
                this.getFormArrayMenuDay(j).push(this.formBuilder.group({ 
                    recipeName: [undefined, Validators.required], 
                    day: [this.getDay(i), Validators.required], 
                }));
            }
        }      
    }

    hasTAKE(value: string,  idx: number){ 
        let i = 0;
        // On retire l'ancienne entrée par l'index
        this.availableBaseDays = this.availableBaseDays.filter(x => x.key != idx);

        // on ajotue pas uen entrée sur une valeur vide
        if(value != ""){
            this.availableBaseDays.push({key: idx, value: value});
        }

        this.availableDays.update((x) => {
           return  x.map((z) => {
                 const l =["", "Jour1", "jour2","Jour3", "jour4"]
                i++;
                // on e prend pas uen valeur deja choisit, hormis si la clé correspond
                return l.filter((y: string)  => {
                    const find = this.availableBaseDays.find(a => a.value == y);
                    if(find){
                        return find?.key == i-1 ? true : false;
                    }
                    return true;
                })
            })
           
        }); console.log(this.availableBaseDays)
    }

    async onGenerateIdea(){
        this.setHasLoading(true);

        //const lastRecipes = await this.menuWeekService.getLast();

        let response;

        try{
            response = await this.groqService.generateMenuRequest();
        }
        catch(e: any){
            this.setHasLoading(false);

            throw new GroqApiError (e);
        }

        const groqMenuIdea = JSON.parse(response.choices[0].message.content as string) as GroqMenuIdea;

      
        this.setHasLoading(false);

        // la liste étant toujours fixé, on boucle sur les recettes et non sur les controls.
        groqMenuIdea.recipes.map((recipe) => {
           const group = this.formBuilder.group({ 
                recipeName: [recipe, Validators.required], 
                day: [undefined, Validators.required], 
            });
            let a =this.availableDays()
            a.push(["", "Jour1", "jour2","Jour3", "jour4"])
              this.availableDays.set(a)
            this.formArrayRecipes.push(group); 
        })

        // suppression si on redemande une génératiuon la même semaine
      /*  await this.menuWeekService.deleteMenuWeek(menuWeek.year, menuWeek.dateWeek);

        const isSuccess = await this.menuWeekService.create(menuWeek);
       
        if(isSuccess){
            this.toastService.success(`Sauvegarde du menu effectuée`);
        }

        this.menuWeekService.setMenuWeek(menuWeek)*/
       
    }

    async onCreateMenus(data: any){
        console.log(data)
    }

    async onToggleEditable(){
        this.setIsEditable(!this.isEditable())
    }

    private getDay(dayNumber: number){
         switch (dayNumber) {
            case 1:
                return 'LUNDI';
            case 2:
                return 'MARDI';
            case 3:
                return 'MERCREDI';
            case 4:
                return 'JEUDI';
            case 5:
                return 'VENDREDI';
            case 6:
                return 'SAMEDI';
            case 7:
                return 'DIMANCHE';
            default:
                return '';
            }
    }

    private setHasLoading(value: boolean){
        this.hasLoading.set(value)
    }

    private setGroqMenuIdea(value: GroqMenuIdea){
        this.groqMenuIdea.set({...value})
    }

    private setIsEditable(value: boolean){
        this.isEditable.set(value)
    }
}
