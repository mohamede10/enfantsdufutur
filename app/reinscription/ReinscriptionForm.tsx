// app/reinscription/ReinscriptionForm.tsx
"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  User, Mail, Lock, Phone, Calendar, MapPin, Upload, CheckCircle,
  ArrowRight, ArrowLeft, GraduationCap, Plus, Trash2, Users, Eye, EyeOff,
  Loader2, Heart, ShoppingCart, Bus, Utensils, X, Minus, RefreshCw, Search, AlertTriangle
} from "lucide-react";

interface Enfant {
  id: string;
  nom: string;
  prenom: string;
  dateNaissance: string;
  lieuNaissance: string;
  sexe: string;
  niveau: string;
  classe: string;
  acteNaissance: File | null;
  photo: File | null;
  bulletin: File | null;
  ancienneClasse: string;
  ancienNiveau: string;
  matricule: string;
}

interface Classe {
  id: number;
  nom: string;
  niveau: string;
  frais_inscription: number;
  total_versement: number;
  reinscription_total_versement: number;
  reinscription_premier_versement: number;
  reinscription_deuxieme_versement: number;
  reinscription_troisieme_versement: number;
  fournitures_obligatoires?: boolean;
}

interface Fourniture {
  id: number;
  nom: string;
  prix_unitaire: number;
  quantite_stock: number;
  selectedQty: number;
  niveaux_cibles: string[];
}

interface TransportOption {
  id: number;
  nom: string;
  prix: number;
  selected: boolean;
  horaireMatin?: string;
  horaireSoir?: string;
  immatriculation?: string;
  chauffeur?: string;
  capacite?: number;
  inscrits?: number;
}

interface CantineOption {
  id: number;
  nom: string;
  prix: number;
  prix_annuel: number;
  selected: boolean;
  date?: string;
  plat?: string;
  accompagnement?: string;
  dessert?: string;
  regime_special?: boolean;
}

export default function ReinscriptionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const niveauParam = searchParams.get("niveau");
  const { data: session, status } = useSession();
  const isParentLoggedIn = status === "authenticated" && (session?.user as any)?.role === "PARENT";

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const isSubmittingRef = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [classes, setClasses] = useState<Classe[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [totalReinscription, setTotalReinscription] = useState(0);

  // Recherche élève
  const [searchMatricule, setSearchMatricule] = useState("");
  const [foundEleve, setFoundEleve] = useState<any>(null);
  const [searchingEleve, setSearchingEleve] = useState(false);
  const [eleveNotFound, setEleveNotFound] = useState(false);

  // Recherche parent par email
  const [searchEmail, setSearchEmail] = useState("");
  const [foundParent, setFoundParent] = useState<any>(null);
  const [searchingParent, setSearchingParent] = useState(false);
  const [parentNotFound, setParentNotFound] = useState(false);

  // Informations PÈRE
  const [pereInfo, setPereInfo] = useState({
    nom: "",
    prenom: "",
    phone: "",
    profession: "",
  });

  // Informations MÈRE
  const [mereInfo, setMereInfo] = useState({
    nom: "",
    prenom: "",
    phone: "",
    profession: "",
  });

  // Email partagé + adresse commune + mot de passe
  const [compteInfo, setCompteInfo] = useState({
    email: "",
    adresse: "",
    password: "",
    confirmPassword: "",
  });

  const [enfants, setEnfants] = useState<Enfant[]>([
    {
      id: crypto.randomUUID(),
      nom: "",
      prenom: "",
      dateNaissance: "",
      lieuNaissance: "",
      sexe: "",
      niveau: niveauParam || "",
      classe: "",
      acteNaissance: null,
      photo: null,
      bulletin: null,
      ancienneClasse: "",
      ancienNiveau: "",
      matricule: "",
    }
  ]);

  const [activeEnfantIndex, setActiveEnfantIndex] = useState(0);

  // Fournitures optionnelles
  const [supplies, setSupplies] = useState<Fourniture[]>([]);
  const [totalFournitures, setTotalFournitures] = useState(0);
  const [loadingSupplies, setLoadingSupplies] = useState(false);
  const [suppliesError, setSuppliesError] = useState<string | null>(null);

  // Fournitures obligatoires
  const [mandatorySuppliesMap, setMandatorySuppliesMap] = useState<Map<string, Fourniture[]>>(new Map());
  const [mandatorySupplies, setMandatorySupplies] = useState<{ enfantId: string; article: Fourniture }[]>([]);
  const [totalMandatorySupplies, setTotalMandatorySupplies] = useState(0);
  const [loadingMandatory, setLoadingMandatory] = useState(false);
  const [mandatoryError, setMandatoryError] = useState<string | null>(null);

  // Transport
  const [transportOptions, setTransportOptions] = useState<TransportOption[]>([]);
  const [totalTransport, setTotalTransport] = useState(0);
  const [loadingTransport, setLoadingTransport] = useState(false);

  // Cantine
  const [cantineOptions, setCantineOptions] = useState<CantineOption[]>([]);
  const [totalCantine, setTotalCantine] = useState(0);
  const [loadingCantine, setLoadingCantine] = useState(false);

  // Boutons d'action pour les étapes facultatives
  const [skipOptionalSupplies, setSkipOptionalSupplies] = useState(false);
  const [skipTransport, setSkipTransport] = useState(false);
  const [skipCantine, setSkipCantine] = useState(false);

  // Récupération des classes
  useEffect(() => {
    fetchClasses();
  }, []);

  // Recalcul du total réinscription
  useEffect(() => {
    let total = 0;
    enfants.forEach(enfant => {
      if (enfant.classe) {
        const matchedClass = classes.find(c => c.nom === enfant.classe);
        if (matchedClass) {
          const montant = matchedClass.reinscription_total_versement ||
            matchedClass.total_versement ||
            matchedClass.frais_inscription ||
            0;
          total += montant;
        }
      }
    });
    setTotalReinscription(total);
  }, [enfants, classes]);

  // Mettre à jour totalFournitures (optionnelles)
  useEffect(() => {
    const total = supplies.reduce((sum, item) => sum + (item.prix_unitaire * item.selectedQty), 0);
    setTotalFournitures(total);
  }, [supplies]);

  // Charger les fournitures et services à l'étape 5
  useEffect(() => {
    if (step === 5) {
      if (mandatorySuppliesMap.size === 0 && !loadingMandatory && !mandatoryError) {
        fetchMandatorySupplies();
      }
      if (supplies.length === 0 && !loadingSupplies && !suppliesError) {
        fetchOptionalSupplies();
      }
      if (transportOptions.length === 0) {
        fetchTransportOptions();
      }
      if (cantineOptions.length === 0) {
        fetchCantineOptions();
      }
    }
  }, [step, mandatorySuppliesMap.size, loadingMandatory, mandatoryError, supplies.length, loadingSupplies, suppliesError, transportOptions.length, cantineOptions.length]);

  // Fonction pour charger les fournitures obligatoires (avec niveaux cibles)
  const fetchMandatorySupplies = async () => {
    try {
      setLoadingMandatory(true);
      setMandatoryError(null);
      const response = await fetch('/api/public/librairie_niveau');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (Array.isArray(data) && data.length > 0) {
        const items = data.map((item: any) => ({
          id: item.id,
          nom: item.nom || "Fourniture sans nom",
          prix_unitaire: item.prix_unitaire || 0,
          quantite_stock: item.quantite_stock || 0,
          selectedQty: 0,
          niveaux_cibles: item.niveaux_cibles || [],
        }));

        const map = new Map<string, Fourniture[]>();
        items.forEach(article => {
          article.niveaux_cibles.forEach((niveau: string) => {
            if (!map.has(niveau)) map.set(niveau, []);
            let qty = 1;
            if (article.nom.includes('Tenue scolaire')) qty = 2;
            else if (article.nom.includes('Ramette')) qty = 2;
            const copy = { ...article, selectedQty: qty };
            map.get(niveau)!.push(copy);
          });
        });
        setMandatorySuppliesMap(map);
      } else {
        setMandatoryError("Aucune fourniture obligatoire trouvée.");
      }
    } catch (e) {
      console.error("Erreur chargement obligatoires:", e);
      setMandatoryError("Impossible de charger les fournitures obligatoires.");
    } finally {
      setLoadingMandatory(false);
    }
  };

  // Fonction pour charger les fournitures optionnelles (sans niveaux cibles)
  const fetchOptionalSupplies = async () => {
    try {
      setLoadingSupplies(true);
      setSuppliesError(null);
      const response = await fetch('/api/public/librairie');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (Array.isArray(data) && data.length > 0) {
        const optionalItems = data
          .filter((item: any) => !item.niveaux_cibles || item.niveaux_cibles.length === 0)
          .map((item: any) => ({
            id: item.id,
            nom: item.nom || "Fourniture sans nom",
            prix_unitaire: item.prix || 0,
            quantite_stock: item.stock || 0,
            selectedQty: 0,
            niveaux_cibles: [],
          }));
        setSupplies(optionalItems);
      } else {
        setSupplies([]);
      }
    } catch (e) {
      console.error("Erreur chargement optionnelles:", e);
      setSuppliesError("Impossible de charger les fournitures optionnelles.");
    } finally {
      setLoadingSupplies(false);
    }
  };

  // Fonction de calcul du prix unitaire effectif
  const getPrixUnitaireEffectif = (article: Fourniture, qty: number): number => {
    if (article.nom.includes('Tenue scolaire')) {
      if (qty === 1) {
        const niveaux = article.niveaux_cibles || [];
        if (niveaux.some(n => n === 'Maternelle' || n === 'Primaire')) return 200000;
        if (niveaux.some(n => n === 'Collège' || n === 'Lycée')) return 250000;
      }
    }
    return article.prix_unitaire;
  };

  // useEffect pour recalculer les articles obligatoires
  useEffect(() => {
    const newMandatory: { enfantId: string; article: Fourniture }[] = [];
    enfants.forEach(enfant => {
      const classeSelectionnee = classes.find(c => c.nom === enfant.classe);
      const fournituresIncluses = classeSelectionnee?.fournitures_obligatoires !== false;
      if (!fournituresIncluses) return;

      const articles = mandatorySuppliesMap.get(enfant.niveau) || [];
      articles.forEach(art => {
        newMandatory.push({ enfantId: enfant.id, article: { ...art } });
      });
    });
    setMandatorySupplies(newMandatory);
  }, [enfants, mandatorySuppliesMap, classes]);

  // useEffect pour recalculer le total des obligatoires
  useEffect(() => {
    const total = mandatorySupplies.reduce((sum, item) => {
      const prixEffectif = getPrixUnitaireEffectif(item.article, item.article.selectedQty);
      return sum + prixEffectif * item.article.selectedQty;
    }, 0);
    setTotalMandatorySupplies(total);
  }, [mandatorySupplies]);

  // Fonction pour modifier les quantités obligatoires
  const handleMandatorySupplyChange = (index: number, delta: number) => {
    setMandatorySupplies(prev => {
      const newList = [...prev];
      const item = newList[index];
      const newQty = Math.max(0, Math.min(item.article.selectedQty + delta, item.article.quantite_stock));
      item.article.selectedQty = newQty;
      return newList;
    });
  };

  // Résumé des fournitures obligatoires pour l'affichage dans le récapitulatif
  const mandatorySummary = useMemo(() => {
    const map = new Map<number, { nom: string; quantiteTotale: number; total: number }>();
    mandatorySupplies.forEach(item => {
      const prixEffectif = getPrixUnitaireEffectif(item.article, item.article.selectedQty);
      const totalLigne = prixEffectif * item.article.selectedQty;
      const existing = map.get(item.article.id);
      if (existing) {
        existing.quantiteTotale += item.article.selectedQty;
        existing.total += totalLigne;
      } else {
        map.set(item.article.id, {
          nom: item.article.nom,
          quantiteTotale: item.article.selectedQty,
          total: totalLigne
        });
      }
    });
    return Array.from(map.values());
  }, [mandatorySupplies]);

  // TRANSPORT : option unique annuelle (simulée)
  const fetchTransportOptions = () => {
    setLoadingTransport(true);
    setTimeout(() => {
      setTransportOptions([
        {
          id: 999,
          nom: "Transport annuel",
          prix: 3000000, // 3 000 000 GNF
          selected: false,
          horaireMatin: "",
          horaireSoir: "",
          immatriculation: "",
          chauffeur: "",
          capacite: 0,
          inscrits: 0,
        }
      ]);
      setLoadingTransport(false);
    }, 300);
  };

  const fetchCantineOptions = async () => {
    try {
      setLoadingCantine(true);
      const res = await fetch("/api/public/cantine");
      const data = await res.json();

      if (Array.isArray(data) && data.length > 0) {
        const items = data.map((item: any) => ({
          id: item.id,
          nom: item.plat || "Menu du jour",
          prix: Number(item.prix) || 0,
          prix_annuel: Number(item.prix_annuel) || 0,
          selected: false,
          date: item.date,
          plat: item.plat,
          accompagnement: item.accompagnement,
          dessert: item.dessert,
          regime_special: item.regime_special || false
        }));
        setCantineOptions(items);
      } else {
        setCantineOptions([]);
      }
    } catch (e) {
      console.error("Erreur chargement cantine", e);
      setCantineOptions([]);
    } finally {
      setLoadingCantine(false);
    }
  };

  // Pré-remplir les informations du parent si connecté
  useEffect(() => {
    if (isParentLoggedIn && session?.user) {
      setCompteInfo(prev => ({
        ...prev,
        email: session.user?.email || "",
        adresse: (session.user as any).adresse || "",
      }));
      setPereInfo(prev => ({
        ...prev,
        nom: (session.user as any).nom || "",
        prenom: (session.user as any).prenom || "",
        phone: (session.user as any).telephone || "",
      }));
      setStep(2);
    }
  }, [isParentLoggedIn, session]);

  const fetchClasses = async () => {
    try {
      const classesRes = await fetch("/api/public/classes");
      const classesData = await classesRes.json();
      setClasses(classesData);
    } catch (error) {
      console.error("Erreur chargement classes:", error);
    } finally {
      setLoadingData(false);
    }
  };

  const getClassesForNiveau = (niveauNom: string) => {
    return classes.filter(c => c.niveau === niveauNom);
  };

  const getNiveauxOptions = () => {
    const niveauxUniques = [...new Set(classes.map(c => c.niveau))];
    return niveauxUniques;
  };

  const handlePereChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPereInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleMereChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setMereInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleCompteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCompteInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleEnfantChange = (index: number, field: keyof Enfant, value: any) => {
    const newEnfants = [...enfants];
    newEnfants[index] = { ...newEnfants[index], [field]: value };
    if (field === 'niveau') {
      newEnfants[index].classe = "";
    }
    setEnfants(newEnfants);
  };

  const handleFileChange = (index: number, field: 'acteNaissance' | 'photo' | 'bulletin', file: File | null) => {
    const newEnfants = [...enfants];
    newEnfants[index][field] = file;
    setEnfants(newEnfants);
  };

  const handleSupplyChange = (index: number, delta: number) => {
    setSupplies(prev =>
      prev.map((item, i) => {
        if (i !== index) return item;
        return {
          ...item,
          selectedQty: Math.max(0, Math.min(item.selectedQty + delta, item.quantite_stock)),
        };
      })
    );
  };

  const toggleTransport = (index: number) => {
    const newOptions = [...transportOptions];
    newOptions[index].selected = !newOptions[index].selected;
    setTransportOptions(newOptions);
    const total = newOptions.filter(o => o.selected).reduce((sum, o) => sum + o.prix, 0);
    setTotalTransport(total);
  };

  const toggleCantine = (index: number) => {
    const newOptions = [...cantineOptions];
    newOptions[index].selected = !newOptions[index].selected;
    setCantineOptions(newOptions);
    const total = newOptions.filter(o => o.selected).reduce((sum, o) => sum + (o.prix_annuel || 0), 0);
    setTotalCantine(total);
  };

  const uploadFile = async (file: File, enfantId: string, type: string): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("enfantId", enfantId);
    formData.append("type", type);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        return data.url;
      }
      return null;
    } catch (error) {
      console.error(`Erreur upload ${type}:`, error);
      return null;
    }
  };

  // ✅ Recherche d'un parent existant par email
  const searchParentByEmail = async () => {
    if (!searchEmail.trim()) return;

    setSearchingParent(true);
    setParentNotFound(false);
    setFoundParent(null);

    try {
      const response = await fetch(`/api/public/parents/search?email=${encodeURIComponent(searchEmail.trim())}`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `HTTP ${response.status}`);
      }

      const data = await response.json();

      if (!data.success || !data.parent) {
        throw new Error(data.message || "Parent non trouvé");
      }

      const parent = data.parent;
      setFoundParent(parent);

      // ✅ Pré-remplir les informations du père
      setPereInfo(prev => ({
        ...prev,
        nom: prev.nom || parent.nom || "",
        prenom: prev.prenom || parent.prenom || "",
        phone: prev.phone || parent.telephone || "",
        profession: prev.profession || parent.profession || "",
      }));

      // ✅ Pré-remplir les informations de la mère
      if (parent.mere) {
        setMereInfo(prev => ({
          ...prev,
          nom: prev.nom || parent.mere.nom || "",
          prenom: prev.prenom || parent.mere.prenom || "",
          phone: prev.phone || parent.mere.telephone || "",
          profession: prev.profession || parent.mere.profession || "",
        }));
      }

      // ✅ Pré-remplir l'email et l'adresse
      setCompteInfo(prev => ({
        ...prev,
        email: prev.email || parent.email || "",
        adresse: prev.adresse || parent.adresse || "",
      }));

    } catch (error) {
      console.error("Erreur recherche parent:", error);
      setParentNotFound(true);
      setFoundParent(null);
    } finally {
      setSearchingParent(false);
    }
  };

  // ✅ Recherche d'un élève existant par matricule
  const searchEleve = async () => {
    if (!searchMatricule.trim()) return;
    setSearchingEleve(true);
    setEleveNotFound(false);
    setFoundEleve(null);
    try {
      const response = await fetch(`/api/public/eleves/search?matricule=${encodeURIComponent(searchMatricule.trim())}`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `HTTP ${response.status}`);
      }

      const data = await response.json();

      if (!data.success || !data.eleve) {
        throw new Error(data.message || "Élève non trouvé");
      }

      setFoundEleve(data.eleve);

      const enfant = enfants[activeEnfantIndex];
      enfant.nom = data.eleve.nom;
      enfant.prenom = data.eleve.prenom;
      enfant.dateNaissance = data.eleve.date_naissance;
      enfant.lieuNaissance = data.eleve.lieu_naissance || "";
      enfant.sexe = data.eleve.sexe || "";
      enfant.matricule = data.eleve.matricule;
      enfant.ancienneClasse = data.eleve.classe_nom || "";
      enfant.ancienNiveau = data.eleve.niveau || "";

      // Pré-remplir les informations du parent si trouvées
      if (data.eleve.parent) {
        const parent = data.eleve.parent;

        if (parent.nom || parent.prenom) {
          setPereInfo(prev => ({
            ...prev,
            nom: prev.nom || parent.nom || "",
            prenom: prev.prenom || parent.prenom || "",
            phone: prev.phone || parent.telephone || "",
          }));
        }

        if (parent.mere_nom || parent.mere_prenom) {
          setMereInfo(prev => ({
            ...prev,
            nom: prev.nom || parent.mere_nom || "",
            prenom: prev.prenom || parent.mere_prenom || "",
            phone: prev.phone || parent.mere_phone || "",
          }));
        }

        if (parent.email) {
          setCompteInfo(prev => ({
            ...prev,
            email: prev.email || parent.email || "",
            adresse: prev.adresse || parent.adresse || "",
          }));
        }
      }

      // Proposer le niveau supérieur
      if (data.eleve.niveau) {
        const niveaux = [...new Set(classes.map(c => c.niveau))];
        const indexActuel = niveaux.indexOf(data.eleve.niveau);
        if (indexActuel < niveaux.length - 1 && indexActuel !== -1) {
          enfant.niveau = niveaux[indexActuel + 1];
        } else {
          enfant.niveau = data.eleve.niveau;
        }
      }

      setEnfants([...enfants]);

    } catch (error) {
      console.error("Erreur recherche élève:", error);
      setEleveNotFound(true);
      setFoundEleve(null);
    } finally {
      setSearchingEleve(false);
    }
  };

  const addEnfant = () => {
    setEnfants([
      ...enfants,
      {
        id: crypto.randomUUID(),
        nom: "",
        prenom: "",
        dateNaissance: "",
        lieuNaissance: "",
        sexe: "",
        niveau: "",
        classe: "",
        acteNaissance: null,
        photo: null,
        bulletin: null,
        ancienneClasse: "",
        ancienNiveau: "",
        matricule: "",
      }
    ]);
    setActiveEnfantIndex(enfants.length);
  };

  const removeEnfant = (index: number) => {
    if (enfants.length === 1) return;
    const newEnfants = enfants.filter((_, i) => i !== index);
    setEnfants(newEnfants);
    if (activeEnfantIndex >= newEnfants.length) {
      setActiveEnfantIndex(newEnfants.length - 1);
    }
  };

  const nextStep = () => {
    if (step === 4) {
      setStep(5);
      window.scrollTo(0, 0);
      return;
    }
    setStep(step + 1);
    window.scrollTo(0, 0);
  };

  const prevStep = () => {
    if (step === 5) {
      setStep(4);
      window.scrollTo(0, 0);
      return;
    }
    setStep(step - 1);
    window.scrollTo(0, 0);
  };

  // getTotalGeneral inclut les obligatoires
  const getTotalGeneral = () => {
    let total = totalReinscription;
    total += totalMandatorySupplies; // toujours incluses
    if (!skipOptionalSupplies) {
      total += totalFournitures;
    }
    if (!skipTransport) total += totalTransport;
    if (!skipCantine) total += totalCantine;
    return total;
  };

  // SUBMIT - Utilise la table REINSCRIPTIONS
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setLoading(true);

    try {
      const filesToUpload = enfants.filter(e => e.acteNaissance || e.photo || e.bulletin).length;
      let uploadedCount = 0;

      const enfantsAvecUrls = await Promise.all(
        enfants.map(async (enfant) => {
          let acteUrl = null;
          let photoUrl = null;
          let bulletinUrl = null;

          if (enfant.acteNaissance) {
            acteUrl = await uploadFile(enfant.acteNaissance, enfant.id, "acte");
            uploadedCount++;
            setUploadProgress({ current: uploadedCount, total: filesToUpload });
          }

          if (enfant.photo) {
            photoUrl = await uploadFile(enfant.photo, enfant.id, "photo");
            uploadedCount++;
            setUploadProgress({ current: uploadedCount, total: filesToUpload });
          }

          if (enfant.bulletin) {
            bulletinUrl = await uploadFile(enfant.bulletin, enfant.id, "bulletin");
            uploadedCount++;
            setUploadProgress({ current: uploadedCount, total: filesToUpload });
          }

          return {
            nom: enfant.nom,
            prenom: enfant.prenom,
            dateNaissance: enfant.dateNaissance,
            lieuNaissance: enfant.lieuNaissance,
            sexe: enfant.sexe,
            niveau: enfant.niveau,
            classe: enfant.classe,
            ancienneClasse: enfant.ancienneClasse,
            ancienNiveau: enfant.ancienNiveau,
            matricule: enfant.matricule,
            acteNaissanceUrl: acteUrl,
            photoUrl: photoUrl,
            bulletinUrl: bulletinUrl,
          };
        })
      );

      const requestBody: any = {
        parentId: isParentLoggedIn ? (session?.user as any).parentId || (session?.user as any).id : null,
        parent: isParentLoggedIn ? null : {
          pereNom: pereInfo.nom,
          perePrenom: pereInfo.prenom,
          perePhone: pereInfo.phone,
          pereProfession: pereInfo.profession,
          mereNom: mereInfo.nom,
          merePrenom: mereInfo.prenom,
          merePhone: mereInfo.phone,
          mereProfession: mereInfo.profession,
          email: compteInfo.email,
          adresse: compteInfo.adresse,
          password: compteInfo.password,
        },
        enfants: enfantsAvecUrls,
        type: "reinscription", // Type réinscription
      };

      // Construction de la liste complète des fournitures
      const allSuppliesToSend = [
        ...mandatorySupplies.filter(s => s.article.selectedQty > 0).map(s => ({
          id: s.article.id,
          nom: s.article.nom,
          prix_unitaire: s.article.prix_unitaire,
          quantite: s.article.selectedQty,
        })),
        ...(skipOptionalSupplies ? [] : supplies.filter(s => s.selectedQty > 0).map(s => ({
          id: s.id,
          nom: s.nom,
          prix_unitaire: s.prix_unitaire,
          quantite: s.selectedQty,
        }))),
      ];

      if (allSuppliesToSend.length > 0) {
        requestBody.fournitures_commande = allSuppliesToSend;
        requestBody.montant_fournitures = totalMandatorySupplies + (skipOptionalSupplies ? 0 : totalFournitures);
      }

      if (!skipTransport) {
        requestBody.transport = transportOptions
          .filter(t => t.selected)
          .map(t => ({ id: t.id, nom: t.nom, prix: t.prix }));
        requestBody.montant_transport = totalTransport;
      }

      if (!skipCantine) {
        requestBody.cantine = cantineOptions
          .filter(c => c.selected)
          .map(c => ({ id: c.id, nom: c.nom, prix: c.prix }));
        requestBody.montant_cantine = totalCantine;
      }

      requestBody.montant_inscription = totalReinscription;
      requestBody.montant_total = getTotalGeneral();

      // Appel à l'API qui gère les réinscriptions
      const response = await fetch("/api/reinscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (data.success) {
        sessionStorage.setItem("reinscription", JSON.stringify({
          parentName: isParentLoggedIn
            ? `${(session?.user as any).prenom} ${(session?.user as any).nom}`
            : `${pereInfo.prenom} ${pereInfo.nom} & ${mereInfo.prenom} ${mereInfo.nom}`,
          enfantsCount: enfants.length,
          reinscriptions: data.reinscriptions,
        }));
        router.push("/reinscription-success");
      } else {
        alert("Erreur: " + data.message);
      }
    } catch (error) {
      console.error("Erreur:", error);
      alert("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
      setUploadProgress({ current: 0, total: 0 });
    }
  };

  const isStepValid = () => {
    if (step === 1) {
      const pereValide = pereInfo.nom && pereInfo.prenom && pereInfo.phone;
      const emailValide = compteInfo.email;
      const mereValide = !mereInfo.nom && !mereInfo.prenom
        ? true
        : mereInfo.nom && mereInfo.prenom && mereInfo.phone;
      return pereValide && emailValide && mereValide;
    }
    if (step === 2) {
      return enfants.every(enfant =>
        enfant.nom && enfant.prenom && enfant.dateNaissance && enfant.niveau && enfant.classe
      );
    }
    if (step === 3) {
      return true;
    }
    if (step === 4) {
      return isParentLoggedIn || (compteInfo.password && compteInfo.password === compteInfo.confirmPassword && compteInfo.password.length >= 6);
    }
    return true;
  };

  const niveauxOptions = getNiveauxOptions();

  if (loadingData) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          {(isParentLoggedIn ? [2, 3, 4, 5] : [1, 2, 3, 4, 5]).map((s) => (
            <div key={s} className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= s ? "bg-blue-600 text-white" : "bg-gray-300 text-gray-900"}`}>
                {step > s ? <CheckCircle className="w-5 h-5" /> : s}
              </div>
              <span className="text-xs mt-1 text-gray-900 hidden md:block">
                {s === 1 && "Parents"}
                {s === 2 && "Enfant(s)"}
                {s === 3 && "Documents"}
                {s === 4 && "Validation"}
                {s === 5 && "Services"}
              </span>
            </div>
          ))}
        </div>
        <div className="relative mt-2">
          <div className="absolute top-0 left-0 h-1 bg-gray-300 rounded-full w-full"></div>
          <div
            className="absolute top-0 left-0 h-1 bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: isParentLoggedIn ? `${((step - 2) / 3) * 100}%` : `${((step - 1) / 4) * 100}%` }}
          ></div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <RefreshCw className="w-12 h-12 text-green-600 mx-auto mb-2" />
          <h1 className="text-2xl font-bold text-black">Réinscription scolaire</h1>
          <p className="text-gray-900">Réinscrivez vos enfants pour la prochaine année scolaire</p>
        </div>

        {loading && uploadProgress.total > 0 && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-600">
              Upload des documents... {uploadProgress.current}/{uploadProgress.total}
            </p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
              ></div>
            </div>
          </div>
        )}

        {isParentLoggedIn && (
          <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
            <p className="text-green-700 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Vous êtes connecté en tant que parent. Vos informations seront utilisées automatiquement.
            </p>
          </div>
        )}

        {/* Étape 1 - Parents */}
        {!isParentLoggedIn && step === 1 && (
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-blue-600" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Informations des parents</h2>
                <p className="text-gray-900 text-sm">Renseignez les informations du père et de la mère</p>
              </div>
            </div>

            {/* ✅ RECHERCHE PARENT EXISTANT */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                  <Search className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-green-900">Vous avez déjà un compte ?</h3>
              </div>
              <p className="text-sm text-green-700 mb-4">
                Entrez votre email pour récupérer automatiquement vos informations.
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  placeholder="Votre email"
                  className="flex-1 px-4 py-2 border border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-black"
                />
                <button
                  type="button"
                  onClick={searchParentByEmail}
                  disabled={searchingParent || !searchEmail.trim()}
                  className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                >
                  {searchingParent ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  Rechercher
                </button>
              </div>
              {parentNotFound && (
                <div className="mt-3 text-red-600 text-sm flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  Aucun parent trouvé avec cet email.
                </div>
              )}
              {foundParent && (
                <div className="mt-3 text-green-600 text-sm flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  Parent trouvé : {foundParent.prenom} {foundParent.nom}
                </div>
              )}
            </div>

            {/* Père */}
            <div className="border border-blue-200 rounded-xl p-5 bg-blue-50/40">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-blue-900">Informations du Père <span className="text-red-500">*</span></h3>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Nom *</label><input type="text" name="nom" value={pereInfo.nom} onChange={handlePereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="Nom du père" required /></div>
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Prénom *</label><input type="text" name="prenom" value={pereInfo.prenom} onChange={handlePereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="Prénom du père" required /></div>
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Téléphone du père *</label><input type="tel" name="phone" value={pereInfo.phone} onChange={handlePereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="+224 6XX XX XX XX" required /></div>
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Profession du père</label><input type="text" name="profession" value={pereInfo.profession} onChange={handlePereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="Ex: Ingénieur, Médecin..." /></div>
              </div>
            </div>

            {/* Mère */}
            <div className="border border-pink-200 rounded-xl p-5 bg-pink-50/40">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-pink-500 rounded-full flex items-center justify-center">
                  <Heart className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-pink-900">Informations de la Mère <span className="text-gray-900 text-sm font-normal">(optionnel)</span></h3>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Nom</label><input type="text" name="nom" value={mereInfo.nom} onChange={handleMereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 text-black" placeholder="Nom de la mère" /></div>
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Prénom</label><input type="text" name="prenom" value={mereInfo.prenom} onChange={handleMereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 text-black" placeholder="Prénom de la mère" /></div>
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Téléphone de la mère</label><input type="tel" name="phone" value={mereInfo.phone} onChange={handleMereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 text-black" placeholder="+224 6XX XX XX XX" /></div>
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Profession de la mère</label><input type="text" name="profession" value={mereInfo.profession} onChange={handleMereChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-400 text-black" placeholder="Ex: Enseignante, Commerçante..." /></div>
              </div>
            </div>

            {/* Email et adresse */}
            <div className="border border-gray-200 rounded-xl p-5 bg-gray-50/40">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                  <Mail className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Informations communes</h3>
              </div>
              <p className="text-sm text-gray-900 mb-4 flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-blue-500" />
                Cet email sera utilisé par les deux parents pour se connecter à la plateforme.
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Email familial *</label><input type="email" name="email" value={compteInfo.email} onChange={handleCompteChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="famille@email.com" required /></div>
                <div><label className="block text-gray-900 mb-2 text-sm font-medium">Adresse familiale</label><input type="text" name="adresse" value={compteInfo.adresse} onChange={handleCompteChange} className="w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="Votre adresse complète" /></div>
              </div>
            </div>
          </div>
        )}

        {/* Étape 2 - Enfants avec recherche par matricule */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3"><GraduationCap className="w-8 h-8 text-blue-600" /><h2 className="text-2xl font-bold text-gray-900">Mes enfants</h2></div>
              <button type="button" onClick={addEnfant} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"><Plus className="w-4 h-4" /> Ajouter un enfant</button>
            </div>
            <p className="text-gray-900">Vous pouvez inscrire plusieurs enfants</p>

            {/* Barre de recherche d'élève existant */}
            <div className="bg-gray-100 p-4 rounded-lg mb-6 border border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-2">Rechercher un élève existant</h3>
              <p className="text-sm text-gray-900 mb-4">Saisissez le matricule de l'élève pour pré-remplir ses informations.</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchMatricule}
                  onChange={(e) => setSearchMatricule(e.target.value)}
                  placeholder="Ex: 20260007"
                  className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                />
                <button
                  type="button"
                  onClick={searchEleve}
                  disabled={searchingEleve || !searchMatricule.trim()}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {searchingEleve ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  Rechercher
                </button>
              </div>
              {eleveNotFound && (
                <div className="mt-3 text-red-600 text-sm flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  Aucun élève trouvé avec ce matricule.
                </div>
              )}
              {foundEleve && (
                <div className="mt-3 text-green-600 text-sm flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  Élève trouvé : {foundEleve.prenom} {foundEleve.nom}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 border-b">
              {enfants.map((enfant, idx) => (
                <div key={enfant.id} onClick={() => setActiveEnfantIndex(idx)} className={`flex items-center gap-2 px-4 py-2 rounded-t-lg transition cursor-pointer ${activeEnfantIndex === idx ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900 hover:bg-gray-200"}`}>
                  <User className="w-4 h-4" /><span>{enfant.nom || enfant.prenom ? `${enfant.prenom || ""} ${enfant.nom || ""}` : `Enfant ${idx + 1}`}</span>
                  {enfants.length > 1 && (<button type="button" onClick={(e) => { e.stopPropagation(); removeEnfant(idx); }} className="ml-2 hover:text-red-500"><Trash2 className="w-3 h-3" /></button>)}
                </div>
              ))}
            </div>
            {enfants.map((enfant, idx) => (
              <div key={enfant.id} className={activeEnfantIndex === idx ? "block" : "hidden"}>
                <div className="bg-blue-50 p-4 rounded-lg mb-6"><h3 className="font-semibold text-blue-800">Enfant {idx + 1}</h3></div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div><label className="block text-gray-900 mb-2">Nom *</label><input type="text" value={enfant.nom} onChange={(e) => handleEnfantChange(idx, 'nom', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="Nom" required /></div>
                  <div><label className="block text-gray-900 mb-2">Prénom *</label><input type="text" value={enfant.prenom} onChange={(e) => handleEnfantChange(idx, 'prenom', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="Prénom" required /></div>
                  <div><label className="block text-gray-900 mb-2">Date de naissance *</label><input type="date" value={enfant.dateNaissance} onChange={(e) => handleEnfantChange(idx, 'dateNaissance', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" required /></div>
                  <div><label className="block text-gray-900 mb-2">Lieu de naissance</label><input type="text" value={enfant.lieuNaissance} onChange={(e) => handleEnfantChange(idx, 'lieuNaissance', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" placeholder="Ville" /></div>
                  <div><label className="block text-gray-900 mb-2">Sexe *</label><select value={enfant.sexe} onChange={(e) => handleEnfantChange(idx, 'sexe', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" required><option value="">Sélectionner</option><option value="M">Masculin</option><option value="F">Féminin</option></select></div>
                  <div><label className="block text-gray-900 mb-2">Niveau *</label><select value={enfant.niveau} onChange={(e) => handleEnfantChange(idx, 'niveau', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" required><option value="">Sélectionner un niveau</option>{niveauxOptions.map((niveau) => (<option key={niveau} value={niveau}>{niveau}</option>))}</select></div>
                  {enfant.niveau && (<div className="mt-4"><label className="block text-gray-900 mb-2">Classe *</label><select value={enfant.classe} onChange={(e) => handleEnfantChange(idx, 'classe', e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black" required><option value="">Sélectionner une classe</option>{getClassesForNiveau(enfant.niveau).map((classe) => (<option key={classe.id} value={classe.nom}>{classe.nom}</option>))}</select></div>)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Étape 3 - Documents */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Upload className="w-8 h-8 text-blue-600" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Documents</h2>
                <p className="text-sm text-gray-900">Téléchargez les documents pour chaque enfant <span className="text-gray-900">(optionnel)</span></p>
              </div>
            </div>
            <p className="text-gray-900">Vous pouvez télécharger les documents pour chaque enfant (facultatif)</p>
            {enfants.map((enfant, idx) => (
              <div key={enfant.id} className="border rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-blue-800 mb-4">{enfant.prenom || "Enfant"} {enfant.nom || ""} - Documents</h3>
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <Upload className="w-8 h-8 text-gray-900 mx-auto mb-2" />
                    <label className="block text-gray-900 font-medium mb-2">Extrait d'acte de naissance <span className="text-gray-900 text-sm">(optionnel)</span></label>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" id={`acte_${idx}`} onChange={(e) => handleFileChange(idx, 'acteNaissance', e.target.files?.[0] || null)} />
                    <button type="button" onClick={() => document.getElementById(`acte_${idx}`)?.click()} className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-200 transition">Choisir un fichier</button>
                    {enfant.acteNaissance && <p className="text-sm text-green-600 mt-2">✓ {enfant.acteNaissance.name}</p>}
                  </div>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <Upload className="w-8 h-8 text-gray-900 mx-auto mb-2" />
                    <label className="block text-gray-900 font-medium mb-2">Photo d'identité <span className="text-gray-900 text-sm">(optionnel)</span></label>
                    <input type="file" accept=".jpg,.jpeg,.png" className="hidden" id={`photo_${idx}`} onChange={(e) => handleFileChange(idx, 'photo', e.target.files?.[0] || null)} />
                    <button type="button" onClick={() => document.getElementById(`photo_${idx}`)?.click()} className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-200 transition">Choisir un fichier</button>
                    {enfant.photo && <p className="text-sm text-green-600 mt-2">✓ {enfant.photo.name}</p>}
                  </div>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <Upload className="w-8 h-8 text-gray-900 mx-auto mb-2" />
                    <label className="block text-gray-900 font-medium mb-2">Bulletin scolaire <span className="text-gray-900 text-sm">(optionnel)</span></label>
                    <input type="file" accept=".pdf" className="hidden" id={`bulletin_${idx}`} onChange={(e) => handleFileChange(idx, 'bulletin', e.target.files?.[0] || null)} />
                    <button type="button" onClick={() => document.getElementById(`bulletin_${idx}`)?.click()} className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-200 transition">Choisir un fichier</button>
                    {enfant.bulletin && <p className="text-sm text-green-600 mt-2">✓ {enfant.bulletin.name}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Étape 4 - Validation / Mot de passe */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Lock className="w-8 h-8 text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900">Confirmation</h2>
            </div>
            {!isParentLoggedIn && (
              <>
                <p className="text-gray-900">Créez un mot de passe pour accéder à la plateforme</p>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-xs font-semibold text-blue-700 mb-1">Père</p>
                    <p className="text-sm text-gray-900 font-medium">{pereInfo.prenom} {pereInfo.nom}</p>
                    <p className="text-xs text-gray-900">{pereInfo.phone}</p>
                    {pereInfo.profession && <p className="text-xs text-gray-900">{pereInfo.profession}</p>}
                  </div>
                  {(mereInfo.nom || mereInfo.prenom) && (
                    <div className="bg-pink-50 border border-pink-200 rounded-lg p-3">
                      <p className="text-xs font-semibold text-pink-700 mb-1">Mère</p>
                      <p className="text-sm text-gray-900 font-medium">{mereInfo.prenom} {mereInfo.nom}</p>
                      <p className="text-xs text-gray-900">{mereInfo.phone}</p>
                      {mereInfo.profession && <p className="text-xs text-gray-900">{mereInfo.profession}</p>}
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-900">Email commun : <strong>{compteInfo.email}</strong></p>

                {/* CHAMP MOT DE PASSE AVEC ŒIL */}
                <div>
                  <label className="block text-gray-900 mb-2">Mot de passe *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={compteInfo.password}
                      onChange={handleCompteChange}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black pr-10"
                      placeholder="Minimum 6 caractères"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-900 hover:text-gray-900 transition"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* CHAMP CONFIRMER MOT DE PASSE AVEC ŒIL */}
                <div>
                  <label className="block text-gray-900 mb-2">Confirmer le mot de passe *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={compteInfo.confirmPassword}
                      onChange={handleCompteChange}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black pr-10"
                      placeholder="Retapez votre mot de passe"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-900 hover:text-gray-900 transition"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {compteInfo.password !== compteInfo.confirmPassword && compteInfo.confirmPassword && (
                  <p className="text-red-500 text-sm">Les mots de passe ne correspondent pas</p>
                )}
              </>
            )}
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-800">
                Récapitulatif : Vous allez réinscrire <strong>{enfants.length}</strong> enfant(s).
                Après validation, vous recevrez un email de confirmation pour chaque enfant.
              </p>
            </div>
          </div>
        )}

        {/* Étape 5 - Services */}
        {step === 5 && (
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <ShoppingCart className="w-8 h-8 text-blue-600" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Services optionnels</h2>
                <p className="text-gray-900 text-sm">Vous pouvez choisir les services supplémentaires pour vos enfants</p>
              </div>
            </div>

            {/* Fournitures scolaires */}
            <div className="border border-blue-200 rounded-xl p-5 bg-blue-50/30">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-semibold text-blue-900">Fournitures scolaires</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSkipOptionalSupplies(!skipOptionalSupplies);
                    setSupplies(supplies.map(s => ({ ...s, selectedQty: 0 })));
                  }}
                  className={`text-sm font-medium transition ${skipOptionalSupplies ? "text-blue-600 hover:text-blue-800" : "text-red-600 hover:text-red-800"}`}
                >
                  {skipOptionalSupplies ? "Réactiver les optionnelles" : "Ignorer les fournitures optionnelles"}
                </button>
              </div>

              {!skipOptionalSupplies ? (
                <>
                  {loadingSupplies ? (
                    <div className="flex justify-center items-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                      <span className="ml-2 text-gray-900">Chargement des fournitures...</span>
                    </div>
                  ) : suppliesError ? (
                    <div className="bg-yellow-50 p-4 rounded-lg text-center text-yellow-700">
                      <p>{suppliesError}</p>
                      <button onClick={fetchOptionalSupplies} className="mt-2 text-blue-600 underline text-sm">Réessayer</button>
                    </div>
                  ) : supplies.length === 0 ? (
                    <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-900">
                      <p>Aucune fourniture optionnelle disponible.</p>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-gray-900 mb-4">Fournitures optionnelles supplémentaires</p>
                      <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                        {supplies.map((item, idx) => (
                          <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded-lg border hover:shadow-md transition">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">{item.nom}</p>
                              <p className="text-sm text-gray-900">{item.prix_unitaire.toLocaleString()} GNF</p>
                              <p className="text-xs text-gray-900">Stock: {item.quantite_stock}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleSupplyChange(idx, -1)}
                                className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-gray-100 disabled:opacity-50"
                                disabled={item.selectedQty === 0}
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="w-8 text-center font-medium text-lg">{item.selectedQty}</span>
                              <button
                                type="button"
                                onClick={() => handleSupplyChange(idx, 1)}
                                className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-gray-100 disabled:opacity-50"
                                disabled={item.selectedQty >= item.quantite_stock}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      {supplies.filter(s => s.selectedQty > 0).length > 0 && (
                        <div className="mt-4 text-right font-semibold text-blue-700">
                          Total optionnelles : {totalFournitures.toLocaleString()} GNF
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-900">
                  <p className="text-sm">Vous avez choisi de ne pas commander de fournitures optionnelles.</p>
                </div>
              )}
            </div>

            {/* Transport scolaire */}
            <div className="border border-green-200 rounded-xl p-5 bg-green-50/30">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <Bus className="w-5 h-5 text-green-600" />
                  <h3 className="text-lg font-semibold text-green-900">Transport scolaire</h3>
                  {!skipTransport && totalTransport > 0 && (
                    <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full text-xs font-semibold">
                      {totalTransport.toLocaleString()} GNF
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSkipTransport(!skipTransport);
                    if (skipTransport) {
                      if (transportOptions.length === 0) fetchTransportOptions();
                    } else {
                      setTransportOptions(transportOptions.map(t => ({ ...t, selected: false })));
                      setTotalTransport(0);
                    }
                  }}
                  className={`text-sm font-medium transition ${skipTransport ? "text-green-600 hover:text-green-800" : "text-red-600 hover:text-red-800"}`}
                >
                  {skipTransport ? "Ajouter le transport" : "Ignorer le transport"}
                </button>
              </div>

              {!skipTransport ? (
                <>
                  {loadingTransport ? (
                    <div className="flex justify-center items-center py-4">
                      <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                      <span className="ml-2 text-gray-900">Chargement des options de transport...</span>
                    </div>
                  ) : transportOptions.length === 0 ? (
                    <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-900">
                      <p>Aucune option de transport disponible pour le moment.</p>
                      <p className="text-sm mt-1">Vous pourrez vous inscrire plus tard.</p>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-gray-900 mb-4">Sélectionnez le transport pour vos enfants</p>
                      <div className="space-y-3 max-h-60 overflow-y-auto">
                        {transportOptions.map((item, idx) => (
                          <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded-lg border hover:shadow-md transition">
                            <div>
                              <p className="font-medium text-gray-900">{item.nom}</p>
                              {item.prix > 0 ? (
                                <p className="text-sm text-gray-900">{item.prix.toLocaleString()} GNF</p>
                              ) : (
                                <p className="text-sm text-gray-900">Prix non défini</p>
                              )}
                              {item.horaireMatin && item.horaireSoir && (
                                <p className="text-xs text-gray-900">
                                  Horaire : {item.horaireMatin} - {item.horaireSoir}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleTransport(idx)}
                              disabled={item.prix <= 0}
                              className={`px-4 py-2 rounded-lg transition ${item.selected
                                ? "bg-green-600 text-white hover:bg-green-700"
                                : item.prix > 0
                                  ? "bg-gray-200 text-gray-900 hover:bg-gray-300"
                                  : "bg-gray-100 text-gray-900 cursor-not-allowed"
                                }`}
                            >
                              {item.selected ? "Sélectionné" : item.prix > 0 ? "Ajouter" : "Indisponible"}
                            </button>
                          </div>
                        ))}
                      </div>
                      {transportOptions.filter(t => t.selected).length > 0 && (
                        <div className="mt-4 text-right font-semibold text-green-700">
                          Total transport : {totalTransport.toLocaleString()} GNF
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-900">
                  <p className="text-sm">Vous avez choisi de ne pas utiliser le transport scolaire.</p>
                  <p className="text-xs mt-1">Vous pourrez vous inscrire plus tard.</p>
                </div>
              )}
            </div>

            {/* Cantine scolaire */}
            <div className="border border-orange-200 rounded-xl p-5 bg-orange-50/30">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-orange-600" />
                  <h3 className="text-lg font-semibold text-orange-900">Cantine scolaire</h3>
                  {!skipCantine && totalCantine > 0 && (
                    <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full text-xs font-semibold">
                      {totalCantine.toLocaleString()} GNF
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSkipCantine(!skipCantine);
                    if (skipCantine) {
                      if (cantineOptions.length === 0) fetchCantineOptions();
                    } else {
                      setCantineOptions(cantineOptions.map(c => ({ ...c, selected: false })));
                      setTotalCantine(0);
                    }
                  }}
                  className={`text-sm font-medium transition ${skipCantine ? "text-orange-600 hover:text-orange-800" : "text-red-600 hover:text-red-800"}`}
                >
                  {skipCantine ? "Ajouter la cantine" : "Ignorer la cantine"}
                </button>
              </div>

              {!skipCantine ? (
                <>
                  {loadingCantine ? (
                    <div className="flex justify-center items-center py-4">
                      <Loader2 className="w-6 h-6 animate-spin text-orange-600" />
                      <span className="ml-2 text-gray-900">Chargement des menus...</span>
                    </div>
                  ) : cantineOptions.length === 0 ? (
                    <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-900">
                      <p>Aucun menu disponible pour le moment.</p>
                      <p className="text-sm mt-1">Vous pourrez vous inscrire plus tard.</p>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-gray-900 mb-4">Sélectionnez la cantine pour vos enfants</p>
                      <div className="space-y-3 max-h-60 overflow-y-auto">
                        {cantineOptions.map((item, idx) => (
                          <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded-lg border hover:shadow-md transition">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">{item.nom}</p>
                              {item.prix_annuel > 0 ? (
                                <p className="text-sm text-orange-600 font-semibold">{item.prix_annuel.toLocaleString()} GNF</p>
                              ) : (
                                <p className="text-sm text-gray-900">Prix non défini</p>
                              )}
                              {item.plat && (
                                <p className="text-xs text-gray-900">{item.plat}</p>
                              )}
                              {item.accompagnement && (
                                <p className="text-xs text-gray-900">+ {item.accompagnement}</p>
                              )}
                              {item.dessert && (
                                <p className="text-xs text-gray-900">{item.dessert}</p>
                              )}
                              {item.regime_special && (
                                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">Régime spécial</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleCantine(idx)}
                              disabled={item.prix_annuel <= 0}
                              className={`px-4 py-2 rounded-lg transition ${item.selected
                                ? "bg-orange-600 text-white hover:bg-orange-700"
                                : item.prix_annuel > 0
                                  ? "bg-gray-200 text-gray-900 hover:bg-gray-300"
                                  : "bg-gray-100 text-gray-900 cursor-not-allowed"
                                }`}
                            >
                              {item.selected ? "Sélectionné" : item.prix_annuel > 0 ? "Ajouter" : "Indisponible"}
                            </button>
                          </div>
                        ))}
                      </div>
                      {cantineOptions.filter(c => c.selected).length > 0 && (
                        <div className="mt-4 text-right font-semibold text-orange-700">
                          Total cantine (annuel) : {totalCantine.toLocaleString()} GNF
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-900">
                  <p className="text-sm">Vous avez choisi de ne pas utiliser la cantine scolaire.</p>
                  <p className="text-xs mt-1">Vous pourrez vous inscrire plus tard.</p>
                </div>
              )}
            </div>

            {/* Récapitulatif des coûts */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="font-semibold text-blue-800 mb-3">Récapitulatif des coûts</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-900">Réinscription + scolarité annuelle</span>
                  <span className="font-semibold text-black">{totalReinscription.toLocaleString()} GNF</span>
                </div>

                {mandatorySummary.length > 0 && (
                  <>
                    {mandatorySummary.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-xs pl-4 text-gray-900">
                        <span>• {item.nom} (x{item.quantiteTotale})</span>
                        <span>{item.total.toLocaleString()} GNF</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-semibold text-blue-700 border-t border-blue-200 pt-1">
                      <span>Total</span>
                      <span>{totalMandatorySupplies.toLocaleString()} GNF</span>
                    </div>
                  </>
                )}

                {!skipOptionalSupplies && totalFournitures > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-900">Fournitures optionnelles</span>
                    <span className="font-semibold text-blue-700">{totalFournitures.toLocaleString()} GNF</span>
                  </div>
                )}

                {!skipTransport && totalTransport > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-900">Transport</span>
                    <span className="font-semibold text-green-700">{totalTransport.toLocaleString()} GNF</span>
                  </div>
                )}

                {!skipCantine && totalCantine > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-900">Cantine</span>
                    <span className="font-semibold text-orange-700">{totalCantine.toLocaleString()} GNF</span>
                  </div>
                )}

                <div className="border-t pt-2 flex justify-between font-bold text-gray-900">
                  <span>Total à payer</span>
                  <span className="text-lg">{getTotalGeneral().toLocaleString()} GNF</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-8 pt-4 border-t text-black">
          {step > (isParentLoggedIn ? 2 : 1) && (
            <button type="button" onClick={prevStep} className="flex items-center gap-2 px-6 py-2 border border-gray-900 rounded-lg hover:bg-gray-50 transition">
              <ArrowLeft className="w-4 h-4" /> Retour
            </button>
          )}
          {step < 5 && (
            <button
              type="button"
              onClick={nextStep}
              disabled={!isStepValid()}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg transition ml-auto ${isStepValid() ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-gray-300 text-gray-900 cursor-not-allowed"}`}
            >
              Suivant <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {step === 5 && (
            <button
              type="submit"
              disabled={loading}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg transition ml-auto font-medium ${
                loading
                  ? "bg-gray-400 text-white cursor-not-allowed pointer-events-none opacity-80"
                  : "bg-green-600 text-white hover:bg-green-700 shadow-md hover:shadow-lg active:scale-95"
              }`}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading
                ? uploadProgress.total > 0
                  ? `Upload... ${uploadProgress.current}/${uploadProgress.total}`
                  : "Envoi en cours..."
                : "Envoyer ma réinscription"}
              {!loading && <GraduationCap className="w-4 h-4" />}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}