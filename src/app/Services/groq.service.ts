import { Injectable } from '@angular/core';
import Groq from 'groq-sdk';
import { environment } from '../../environments/environment';

const SYSTEM_PROMPT = `Tu es un chef cuisinier spécialisé dans la cuisine familiale du quotidien : simple, économique, facile à réaliser.

OBJECTIF
Proposer exactement 7 recettes pour les repas du soir de la semaine, toutes différentes (même sous un nom légèrement différent).

RÈGLES
- Cuisine exclusivement française ou italienne, avec des plats simples (traditionnels, familiaux ou variantes modernes), en respectant leurs ingrédients, associations et techniques. Aucune autre cuisine du monde.
- Répartition obligatoire sur les 7 recettes :
  - 3 plats de la cuisine française classique ou familiale
  - 2 plats italiens
  - 2 plats du terroir français, issus de deux régions différentes
- Interdits : soupe, dessert, entrée.
- Les plats froids sont acceptés (salades composées repas).
- Varier les ingrédients, les protéines (boeuf, volaille, porc, poisson, oeufs, légumes), les accompagnements et les types de plats. Éviter de répéter les mêmes associations.
- Noms de recettes sans caractères spéciaux : uniquement des lettres, des chiffres et des espaces (pas de symboles ni d'emojis). Ponctuation autorisée.

FORMAT DE RÉPONSE
- Répondre obligatoirement avec un objet JSON contenant une clé "recipes", qui est un tableau simple de exactement 7 chaînes de caractères.
- Chaque élément est uniquement le nom de la recette, sans préfixe, sans numéro, sans jour de la semaine.
- Aucun autre champ, aucun texte avant ou après le JSON.
- Répondre en français.`;

@Injectable({
    providedIn: 'root',
})
export class GroqService {

    constructor() { }

    async generateMenuRequest(){
        const groq = new Groq({ apiKey: environment.groqApiKey,  dangerouslyAllowBrowser: true });

        const response = await groq.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: SYSTEM_PROMPT
                },
                /*{
                    role: "user",
                    content: ``
                }*/
            ],
            model: "openai/gpt-oss-120b",
            max_completion_tokens: 16000,
            response_format: {
                type: "json_schema",
                json_schema: {
                    name: "response",
                    strict: true,
                    schema: {
                        type: "object",
                        properties: {
                            recipes: { 
                                type: "array",
                                items: { type: "string" },
                                minItems: 7,
                                maxItems: 7,
                            },
                        },
                        required: ["recipes"],
                        additionalProperties: false,              
                    }
                }
            }
            /*response_format: {
                type: "json_schema",
                json_schema: {
                    name: "response",
                    strict: true,
                    schema: {
                        type: "object", // MenuWeek
                        properties: {
                            year: { type: "number" },
                            dateWeek: { type: "number" },
                            menuDays: {
                                type: "array", // MenuDays
                                minItems: 7,
                                maxItems: 7,
                                items: {
                                    type: "object",
                                    properties: {
                                        day: { type: "string", enum: ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"] },
                                        menuDayPeriods: {
                                            type: "array",// MenuDayPeriods
                                            minItems: 2,
                                            maxItems: 2,
                                            items: {
                                                type: "object",
                                                properties: {
                                                    period: { type: "number", enum: [1, 2] },
                                                    recipeName: { type: "string" }, 
                                                } ,
                                                required: ["period", "recipeName"],
                                                additionalProperties: false  
                                            }                            
                                        },
                                    },
                                    required: ["day", "menuDayPeriods"],
                                    additionalProperties: false    
                                }
                            },                        
                        },
                        required: ["year","dateWeek","menuDays"],
                        additionalProperties: false 
                    }
                }
            }*/
        });

        return response;
    } 
}
