// app/dashboard/admin/classes/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Users,
  BookOpen,
  MapPin,
  User,
  CheckCircle,
  XCircle,
  School,
  Loader2,
  DollarSign,
  AlertTriangle,
  X,
  CreditCard
} from "lucide-react";
import * as XLSX from 'xlsx';

interface Classe {
  id: number;
  nom: string;
  niveau: string;
  capacite: number;
  effectif: number;
  frais_inscription: number;
  fournitures_obligatoires: boolean;
  statut: "active" | "inactive";
  horaires: string;
  // Versements pour les préinscriptions
  premier_versement: number;
  deuxieme_versement: number;
  troisieme_versement: number;
  total_versement: number;
  // Versements pour les réinscriptions
  reinscription_premier_versement: number;
  reinscription_deuxieme_versement: number;
  reinscription_troisieme_versement: number;
  reinscription_total_versement: number;
}

interface Eleve {
  id: number;
  nom: string;
  prenom: string;
  matricule: string;
  dateNaissance: string;
  lieuNaissance: string;
  sexe: "M" | "F";
  telephone: string;
  parentNom: string;
  parentTelephone: string;
  dateInscription: string;
  statut: "actif" | "inactif";
  photo_url: string | null;
}

interface Notification {
  id: number;
  type: "success" | "error" | "warning" | "info";
  message: string;
}

interface FournitureObligatoire {
  id: number;
  nom: string;
  prix_unitaire: number;
  niveaux_cibles: string[];
}

export default function GestionClassesPage() {
  const [classes, setClasses] = useState<Classe[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedNiveau, setSelectedNiveau] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingClasse, setEditingClasse] = useState<Classe | null>(null);
  const [selectedClasse, setSelectedClasse] = useState<Classe | null>(null);
  const [showElevesModal, setShowElevesModal] = useState(false);
  const [selectedClasseEleves, setSelectedClasseEleves] = useState<Eleve[]>([]);
  const [searchEleve, setSearchEleve] = useState("");
  const [elevesCurrentPage, setElevesCurrentPage] = useState(1);
  const [formData, setFormData] = useState({
    nom: "",
    niveau: "",
    capacite_max: 30,
    frais_inscription: 0,
    fournitures_obligatoires: true,
    // Préinscriptions
    premier_versement: 0,
    deuxieme_versement: 0,
    troisieme_versement: 0,
    total_versement: 0,
    // Réinscriptions
    reinscription_premier_versement: 0,
    reinscription_deuxieme_versement: 0,
    reinscription_troisieme_versement: 0,
    reinscription_total_versement: 0
  });

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [classeToDelete, setClasseToDelete] = useState<{ id: number; nom: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [fournituresObligatoires, setFournituresObligatoires] = useState<FournitureObligatoire[]>([]);
  const [loadingFournitures, setLoadingFournitures] = useState(false);

  const itemsPerPage = 10;
  const elevesPerPage = 8;

  // Mise à jour automatique des totaux
  useEffect(() => {
    // Total préinscriptions
    const total = (formData.premier_versement || 0) +
      (formData.deuxieme_versement || 0) +
      (formData.troisieme_versement || 0);
    setFormData(prev => ({ ...prev, total_versement: total }));
  }, [formData.premier_versement, formData.deuxieme_versement, formData.troisieme_versement]);

  useEffect(() => {
    // Total réinscriptions
    const totalReinscription = (formData.reinscription_premier_versement || 0) +
      (formData.reinscription_deuxieme_versement || 0) +
      (formData.reinscription_troisieme_versement || 0);
    setFormData(prev => ({ ...prev, reinscription_total_versement: totalReinscription }));
  }, [formData.reinscription_premier_versement, formData.reinscription_deuxieme_versement, formData.reinscription_troisieme_versement]);

  const addNotification = (type: Notification["type"], message: string) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  const removeNotification = (id: number) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (!showForm || fournituresObligatoires.length > 0 || loadingFournitures) return;
    const load = async () => {
      setLoadingFournitures(true);
      try {
        const res = await fetch('/api/public/librairie_niveau');
        const data = await res.json();
        if (Array.isArray(data)) {
          setFournituresObligatoires(
            data.map((item: any) => ({
              id: Number(item.id),
              nom: item.nom || 'Fourniture sans nom',
              prix_unitaire: Number(item.prix_unitaire) || 0,
              niveaux_cibles: Array.isArray(item.niveaux_cibles) ? item.niveaux_cibles : [],
            }))
          );
        }
      } catch (e) {
        console.error('Erreur chargement fournitures obligatoires:', e);
      } finally {
        setLoadingFournitures(false);
      }
    };
    load();
  }, [showForm, fournituresObligatoires.length, loadingFournitures]);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/classes");
      const data = await response.json();
      setClasses(data);
    } catch (error) {
      console.error("Erreur:", error);
      addNotification("error", "Erreur lors du chargement des classes");
    } finally {
      setLoading(false);
    }
  };

  const fetchElevesByClasse = async (classeId: number) => {
    try {
      const response = await fetch(`/api/admin/classes/${classeId}/eleves`);
      const data = await response.json();
      setSelectedClasseEleves(data);
    } catch (error) {
      console.error("Erreur:", error);
      setSelectedClasseEleves([]);
      addNotification("error", "Erreur lors du chargement des élèves");
    }
  };

  const openConfirmModal = (id: number, nom: string) => {
    setClasseToDelete({ id, nom });
    setShowConfirmModal(true);
  };

  const handleDelete = async () => {
    if (!classeToDelete) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/classes?id=${classeToDelete.id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchClasses();
        setShowConfirmModal(false);
        setClasseToDelete(null);
        addNotification("success", `Classe "${classeToDelete.nom}" supprimée avec succès`);
      } else {
        addNotification("error", "Erreur lors de la suppression de la classe");
      }
    } catch (error) {
      console.error("Erreur:", error);
      addNotification("error", "Erreur lors de la suppression");
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation des frais d'inscription
    if (!formData.frais_inscription || formData.frais_inscription <= 0) {
      addNotification("warning", "Veuillez saisir le montant des frais d'inscription");
      return;
    }

    // Validation des échéances
    if (!formData.premier_versement || formData.premier_versement <= 0 ||
      !formData.deuxieme_versement || formData.deuxieme_versement <= 0 ||
      !formData.troisieme_versement || formData.troisieme_versement <= 0) {
      addNotification("warning", "Veuillez saisir les montants des 3 versements");
      return;
    }

    // Vérification de la cohérence des montants
    const totalPayable = formData.premier_versement + formData.deuxieme_versement + formData.troisieme_versement;
    if (totalPayable !== formData.frais_inscription) {
      addNotification("warning", `Le total des versements (${totalPayable.toLocaleString()} GNF) ne correspond pas aux frais de scolarité (${formData.frais_inscription.toLocaleString()} GNF)`);
      return;
    }

    try {
      const response = await fetch("/api/admin/classes", {
        method: editingClasse ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingClasse ? { id: editingClasse.id, ...formData } : formData),
      });

      if (response.ok) {
        await fetchClasses();
        setShowForm(false);
        setEditingClasse(null);
        setFormData({
          nom: "",
          niveau: "",
          capacite_max: 30,
          frais_inscription: 0,
          fournitures_obligatoires: true,
          premier_versement: 0,
          deuxieme_versement: 0,
          troisieme_versement: 0,
          total_versement: 0,
          reinscription_premier_versement: 0,
          reinscription_deuxieme_versement: 0,
          reinscription_troisieme_versement: 0,
          reinscription_total_versement: 0
        });
        addNotification("success", editingClasse ? "Classe modifiée avec succès" : "Classe créée avec succès");
      } else {
        const error = await response.json();
        addNotification("error", error.error || "Erreur lors de l'enregistrement");
      }
    } catch (error) {
      console.error("Erreur:", error);
      addNotification("error", "Erreur lors de l'enregistrement");
    }
  };

  const handleViewEleves = async (classe: Classe) => {
    setSelectedClasse(classe);
    await fetchElevesByClasse(classe.id);
    setElevesCurrentPage(1);
    setSearchEleve("");
    setShowElevesModal(true);
  };

  const exportToExcel = () => {
    try {
      const exportData = classes.map(c => ({
        'Classe': c.nom,
        'Niveau': c.niveau,
        'Effectif': c.effectif || 0,
        'Capacité': c.capacite || 0,
        'Taux remplissage': c.capacite > 0 ? `${Math.round(((c.effectif || 0) / c.capacite) * 100)}%` : 'N/A',
        'Frais scolarité': `${(c.frais_inscription || 0).toLocaleString()} GNF`,
        'Fournitures obligatoires': c.fournitures_obligatoires !== false ? 'Oui' : 'Non',
        '1er Versement': `${(c.premier_versement || 0).toLocaleString()} GNF`,
        '2ème Versement': `${(c.deuxieme_versement || 0).toLocaleString()} GNF`,
        '3ème Versement': `${(c.troisieme_versement || 0).toLocaleString()} GNF`,
        'Total Versements': `${(c.total_versement || 0).toLocaleString()} GNF`,
        'Statut': c.statut === 'active' ? 'Active' : 'Inactive'
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const colWidths = [
        { wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 15 },
        { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 10 }
      ];
      ws['!cols'] = colWidths;

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Classes');

      const fileName = `classes_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
      addNotification("success", "Export Excel effectué avec succès");
    } catch (error) {
      addNotification("error", "Erreur lors de l'export Excel");
    }
  };

  const getStatutBadge = (statut: string) => {
    if (statut === "active") {
      return <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Active</span>;
    }
    return <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs flex items-center gap-1"><XCircle className="w-3 h-3" /> Inactive</span>;
  };

  const getTauxRemplissage = (effectif: number, capacite: number) => {
    if (capacite === 0) return { color: "bg-gray-900", text: "N/A" };
    const taux = (effectif / capacite) * 100;
    if (taux >= 90) return { color: "bg-red-500", text: "Saturée" };
    if (taux >= 70) return { color: "bg-yellow-500", text: "Élevé" };
    return { color: "bg-green-500", text: "Normal" };
  };

  const niveaux = ["all", ...new Set(classes.map(c => c.niveau))];

  const filteredClasses = classes.filter(classe => {
    const matchesSearch =
      classe.nom?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesNiveau = selectedNiveau === "all" || classe.niveau === selectedNiveau;
    return matchesSearch && matchesNiveau;
  });

  const totalPages = Math.ceil(filteredClasses.length / itemsPerPage);
  const paginatedClasses = filteredClasses.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const filteredEleves = selectedClasseEleves.filter(eleve =>
    eleve.nom?.toLowerCase().includes(searchEleve.toLowerCase()) ||
    eleve.prenom?.toLowerCase().includes(searchEleve.toLowerCase()) ||
    eleve.matricule?.includes(searchEleve)
  );

  const totalElevesPages = Math.ceil(filteredEleves.length / elevesPerPage);
  const paginatedEleves = filteredEleves.slice((elevesCurrentPage - 1) * elevesPerPage, elevesCurrentPage * elevesPerPage);

  const totalClasses = classes.length;
  const totalEleves = classes.reduce((acc, c) => acc + (c.effectif || 0), 0);
  const totalCapacite = classes.reduce((acc, c) => acc + (c.capacite || 0), 0);
  const tauxRemplissageGlobal = totalCapacite > 0 ? Math.round((totalEleves / totalCapacite) * 100) : 0;

  const getDefaultQtyFourniture = (nom: string) =>
    nom.includes('Tenue scolaire') || nom.includes('Ramette') ? 2 : 1;
  const fournituresPourNiveau = formData.niveau
    ? fournituresObligatoires.filter((f) => (f.niveaux_cibles || []).includes(formData.niveau))
    : [];
  const totalFournituresNiveau = fournituresPourNiveau.reduce(
    (sum, f) => sum + f.prix_unitaire * getDefaultQtyFourniture(f.nom),
    0
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* Notifications Toast */}
      <div className="fixed top-20 right-4 z-50 space-y-2">
        {notifications.map((notification) => (
          <div
            key={notification.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg animate-in slide-in-from-right duration-300 ${notification.type === "success"
              ? "bg-green-50 border-l-4 border-green-500 text-green-800"
              : notification.type === "error"
                ? "bg-red-50 border-l-4 border-red-500 text-red-800"
                : notification.type === "warning"
                  ? "bg-yellow-50 border-l-4 border-yellow-500 text-yellow-800"
                  : "bg-blue-50 border-l-4 border-blue-500 text-blue-800"
              }`}
          >
            <div className="flex-1">
              {notification.type === "success" && <CheckCircle className="w-5 h-5 text-green-500" />}
              {notification.type === "error" && <XCircle className="w-5 h-5 text-red-500" />}
              {notification.type === "warning" && <AlertTriangle className="w-5 h-5 text-yellow-500" />}
              {notification.type === "info" && <School className="w-5 h-5 text-blue-500" />}
            </div>
            <p className="text-sm font-medium">{notification.message}</p>
            <button
              onClick={() => removeNotification(notification.id)}
              className="ml-4 text-gray-900 hover:text-gray-900 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-black">Gestion des classes</h1>
          <p className="text-gray-900">Gérez toutes les classes de l'école</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportToExcel}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Exporter Excel
          </button>
          <button onClick={() => {
            setEditingClasse(null);
            setFormData({
              nom: "",
              niveau: "",
              capacite_max: 30,
              frais_inscription: 0,
              fournitures_obligatoires: true,
              premier_versement: 0,
              deuxieme_versement: 0,
              troisieme_versement: 0,
              total_versement: 0,
              reinscription_premier_versement: 0,
              reinscription_deuxieme_versement: 0,
              reinscription_troisieme_versement: 0,
              reinscription_total_versement: 0
            });
            setShowForm(true);
          }} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2">
            <Plus className="w-4 h-4" /> Nouvelle classe
          </button>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-900 text-sm">Total classes</p><p className="text-2xl font-bold text-blue-600">{totalClasses}</p></div>
            <School className="w-8 h-8 text-blue-700" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-900 text-sm">Total élèves</p><p className="text-2xl font-bold text-green-600">{totalEleves}</p></div>
            <Users className="w-8 h-8 text-green-700" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-900 text-sm">Capacité totale</p><p className="text-2xl font-bold text-orange-600">{totalCapacite}</p></div>
            <GraduationCap className="w-8 h-8 text-orange-700" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-900 text-sm">Taux remplissage</p><p className="text-2xl font-bold text-purple-600">{tauxRemplissageGlobal}%</p></div>
            <Users className="w-8 h-8 text-purple-700" />
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1">
            <div className="relative text-black">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-900" />
              <input
                type="text"
                placeholder="Rechercher une classe..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 border rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <select
            value={selectedNiveau}
            onChange={(e) => {
              setSelectedNiveau(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 border rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les niveaux</option>
            {niveaux.filter(n => n !== "all").map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      {/* Tableau des classes */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Niveau</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Classe</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Effectif</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Taux remplissage</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Frais scolarité</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Fournitures</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Plan paiement inscription</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Plan paiement réinscription</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {paginatedClasses.map((classe) => {
                const taux = classe.capacite > 0 ? Math.round((classe.effectif / classe.capacite) * 100) : 0;
                const tauxRemplissage = getTauxRemplissage(classe.effectif || 0, classe.capacite || 1);
                return (
                  <tr key={classe.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-black">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-blue-500" />
                        {classe.niveau}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-black">{classe.nom}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-black">{classe.effectif || 0}/{classe.capacite || 0}</td>
                    <td className="px-6 py-4 text-black">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-gray-200 rounded-full h-2">
                          <div
                            className={`${tauxRemplissage.color} h-2 rounded-full transition-all`}
                            style={{ width: `${Math.min(taux, 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-black">{taux}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-sm font-bold text-black">{classe.frais_inscription?.toLocaleString()} GNF</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {classe.fournitures_obligatoires !== false ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">
                          <CheckCircle className="w-3 h-3" /> Incluses
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
                          <XCircle className="w-3 h-3" /> Non incluses
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-900 w-24">1er Versement:</span>
                          <span className="font-medium text-blue-600">{classe.premier_versement?.toLocaleString()} GNF</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-900 w-24">2ème Versement:</span>
                          <span className="font-medium text-blue-600">{classe.deuxieme_versement?.toLocaleString()} GNF</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-900 w-24">3ème Versement:</span>
                          <span className="font-medium text-blue-600">{classe.troisieme_versement?.toLocaleString()} GNF</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs border-t pt-1 mt-1">
                          <span className="text-gray-900 font-medium w-24">Total:</span>
                          <span className="font-bold text-green-700">{classe.total_versement?.toLocaleString()} GNF</span>
                        </div>
                      </div>
                    </td>
                    {/* ⭐ Nouvelle colonne pour les réinscriptions */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-900 w-24">1er Versement:</span>
                          <span className="font-medium text-indigo-600">{classe.reinscription_premier_versement?.toLocaleString()} GNF</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-900 w-24">2ème Versement:</span>
                          <span className="font-medium text-indigo-600">{classe.reinscription_deuxieme_versement?.toLocaleString()} GNF</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-900 w-24">3ème Versement:</span>
                          <span className="font-medium text-indigo-600">{classe.reinscription_troisieme_versement?.toLocaleString()} GNF</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs border-t pt-1 mt-1">
                          <span className="text-gray-900 font-medium w-24">Total:</span>
                          <span className="font-bold text-purple-700">{classe.reinscription_total_versement?.toLocaleString()} GNF</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">{getStatutBadge(classe.statut)}</td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => handleViewEleves(classe)} className="text-indigo-600 hover:text-indigo-800 transition" title="Voir élèves">
                          <Users className="w-4 h-4" />
                        </button>
                        <button onClick={() => {
                          setEditingClasse(classe);
                          setFormData({
                            nom: classe.nom || "",
                            niveau: classe.niveau || "",
                            capacite_max: classe.capacite || 30,
                            frais_inscription: classe.frais_inscription || 0,
                            fournitures_obligatoires: classe.fournitures_obligatoires !== false,
                            // ⭐ Préinscriptions
                            premier_versement: classe.premier_versement || 0,
                            deuxieme_versement: classe.deuxieme_versement || 0,
                            troisieme_versement: classe.troisieme_versement || 0,
                            total_versement: classe.total_versement || 0,
                            // ⭐ Réinscriptions
                            reinscription_premier_versement: classe.reinscription_premier_versement || 0,
                            reinscription_deuxieme_versement: classe.reinscription_deuxieme_versement || 0,
                            reinscription_troisieme_versement: classe.reinscription_troisieme_versement || 0,
                            reinscription_total_versement: classe.reinscription_total_versement || 0
                          });
                          setShowForm(true);
                        }} className="text-green-600 hover:text-green-800 transition" title="Modifier">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => openConfirmModal(classe.id, classe.nom)} className="text-red-600 hover:text-red-800 transition" title="Supprimer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 border-t flex justify-between items-center">
            <p className="text-sm text-gray-900">{filteredClasses.length} classes</p>
            <div className="flex gap-2 text-black">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-1 text-sm">{currentPage} / {totalPages}</span>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de confirmation de suppression */}
      {showConfirmModal && classeToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Confirmer la suppression</h2>
              </div>
            </div>

            <div className="p-6">
              <p className="text-gray-900 mb-2">
                Êtes-vous sûr de vouloir supprimer cette classe ?
              </p>
              <p className="font-medium text-gray-900 bg-gray-50 p-3 rounded-lg mb-4">
                {classeToDelete.nom}
              </p>
              <p className="text-sm text-red-600 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Cette action est irréversible. Tous les élèves de cette classe seront affectés.
              </p>
            </div>

            <div className="p-6 border-t bg-gray-50 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  setClasseToDelete(null);
                }}
                className="px-4 py-2 border rounded-lg hover:bg-gray-100 transition"
                disabled={deleting}
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-2 disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Supprimer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Élèves */}
      {showElevesModal && selectedClasse && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[85vh] overflow-y-auto">
            <div className="p-6 border-b sticky top-0 bg-white">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-black">Élèves - {selectedClasse.nom}</h2>
                  <p className="text-gray-900 text-sm">Effectif: {selectedClasseEleves.length}/{selectedClasse.capacite}</p>
                </div>
                <button onClick={() => setShowElevesModal(false)} className="text-gray-900 hover:text-gray-900">✕</button>
              </div>
            </div>
            <div className="p-6 text-black">
              <div className="mb-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-900" />
                  <input
                    type="text"
                    placeholder="Rechercher un élève..."
                    value={searchEleve}
                    onChange={(e) => { setSearchEleve(e.target.value); setElevesCurrentPage(1); }}
                    className="w-full pl-9 pr-4 py-2 text-black border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedEleves.map((eleve) => (
                  <div key={eleve.id} className="bg-gray-50 rounded-lg p-4 hover:shadow-md transition">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        {eleve.photo_url ? (
                          <img
                            src={eleve.photo_url}
                            alt={`${eleve.prenom} ${eleve.nom}`}
                            className="w-12 h-12 rounded-full object-cover border-2 border-blue-300"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                              (e.target as HTMLImageElement).nextSibling?.style.removeProperty('display');
                            }}
                          />
                        ) : null}
                        <div
                          className={`w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center ${eleve.photo_url ? 'hidden' : ''}`}
                        >
                          <User className="w-6 h-6 text-blue-600" />
                        </div>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-black">{eleve.prenom} {eleve.nom}</h3>
                        <p className="text-sm text-gray-900">Matricule: {eleve.matricule}</p>
                        <p className="text-sm text-gray-900">Parent: {eleve.parentNom || "-"}</p>
                        <p className="text-xs text-gray-900 mt-1">
                          Né(e) le: {new Date(eleve.dateNaissance).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {filteredEleves.length === 0 && (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-900 mx-auto mb-3" />
                  <p className="text-gray-900">Aucun élève trouvé</p>
                </div>
              )}
              {totalElevesPages > 1 && (
                <div className="flex justify-center gap-2 mt-6 pt-4 border-t">
                  <button
                    onClick={() => setElevesCurrentPage(p => Math.max(1, p - 1))}
                    disabled={elevesCurrentPage === 1}
                    className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-3 py-1 text-sm">
                    Page {elevesCurrentPage} / {totalElevesPages}
                  </span>
                  <button
                    onClick={() => setElevesCurrentPage(p => Math.min(totalElevesPages, p + 1))}
                    disabled={elevesCurrentPage === totalElevesPages}
                    className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
            <div className="p-6 border-t bg-gray-50 flex justify-end">
              <button onClick={() => setShowElevesModal(false)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Formulaire avec plan de paiement */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-black">{editingClasse ? "Modifier" : "Ajouter"} une classe</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Informations générales */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Nom de la classe *</label>
                  <input
                    type="text"
                    value={formData.nom || ""}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                    required
                    placeholder="Ex: 6ème A"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Niveau *</label>
                  <select
                    value={formData.niveau || ""}
                    onChange={(e) => setFormData({ ...formData, niveau: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                    required
                  >
                    <option value="">Sélectionner un niveau</option>
                    <option value="Maternelle">Maternelle</option>
                    <option value="Primaire">Primaire</option>
                    <option value="Collège">Collège</option>
                    <option value="Lycée">Lycée</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Capacité maximale</label>
                <input
                  type="number"
                  value={formData.capacite_max || 30}
                  onChange={(e) => setFormData({ ...formData, capacite_max: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                  min="1"
                  placeholder="Nombre maximum d'élèves"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Frais de scolarité (GNF) *</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-900" />
                  <input
                    type="number"
                    value={formData.frais_inscription || ""}
                    onChange={(e) => setFormData({ ...formData, frais_inscription: parseInt(e.target.value) || 0 })}
                    className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                    min="0"
                    step="10000"
                    required
                    placeholder="Ex: 5900000"
                  />
                </div>
                <p className="text-xs text-gray-900 mt-1">
                  Montant total des frais de scolarité pour cette classe
                </p>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.fournitures_obligatoires}
                    onChange={(e) => setFormData({ ...formData, fournitures_obligatoires: e.target.checked })}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-gray-900">
                      Inclure les frais de fournitures obligatoires
                    </span>
                    <span className="block text-xs text-gray-700 mt-1">
                      Lorsque cette case est cochée, les fournitures obligatoires du niveau sont automatiquement ajoutées aux frais lors de l'inscription et de la réinscription pour cette classe. Décochez-la si cette classe ne doit pas recevoir ces frais de fournitures.
                    </span>
                  </div>
                </label>

                <div className={`mt-4 rounded-lg border bg-white p-3 ${formData.fournitures_obligatoires ? 'border-amber-200' : 'border-gray-200 opacity-70'}`}>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <p className="text-sm font-medium text-gray-900">
                      Fournitures obligatoires {formData.niveau ? `(${formData.niveau})` : ''}
                    </p>
                    {formData.niveau && (
                      <span className="text-xs font-semibold text-amber-700">
                        Total: {totalFournituresNiveau.toLocaleString()} GNF
                      </span>
                    )}
                  </div>

                  {!formData.niveau ? (
                    <p className="text-xs text-gray-600">Sélectionnez un niveau pour afficher la liste des fournitures et les prix.</p>
                  ) : loadingFournitures ? (
                    <p className="text-xs text-gray-600">Chargement des fournitures...</p>
                  ) : fournituresPourNiveau.length === 0 ? (
                    <p className="text-xs text-gray-600">Aucune fourniture obligatoire configurée pour ce niveau.</p>
                  ) : (
                    <div className="max-h-48 overflow-y-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b text-left text-gray-600">
                            <th className="py-1 pr-2 font-medium">Fourniture</th>
                            <th className="py-1 pr-2 font-medium text-center">Qté</th>
                            <th className="py-1 pr-2 font-medium text-right">Prix unitaire</th>
                            <th className="py-1 font-medium text-right">Sous-total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {fournituresPourNiveau.map((f) => {
                            const qte = getDefaultQtyFourniture(f.nom);
                            return (
                              <tr key={f.id} className="border-b last:border-0">
                                <td className="py-1 pr-2 text-gray-900">{f.nom}</td>
                                <td className="py-1 pr-2 text-center text-gray-700">{qte}</td>
                                <td className="py-1 pr-2 text-right text-gray-700">{f.prix_unitaire.toLocaleString()} GNF</td>
                                <td className="py-1 text-right font-medium text-gray-900">{(f.prix_unitaire * qte).toLocaleString()} GNF</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <p className="mt-2 text-[11px] text-gray-500">
                    * Liste basée sur les fournitures obligatoires configurées (librairie, niveaux ciblés). Les quantités affichées correspondent aux quantités par défaut appliquées à l'inscription/réinscription.
                  </p>
                </div>
              </div>

              {/* ⭐ Plan de paiement avec 3 versements */}
              <div className="border-t pt-4 mt-4">
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Plan de paiement inscription</h3>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        1er Versement *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={formData.premier_versement || ""}
                          onChange={(e) => setFormData({ ...formData, premier_versement: parseInt(e.target.value) || 0 })}
                          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                          min="0"
                          step="10000"
                          required
                          placeholder="Ex: 2800000"
                        />
                      </div>
                      <p className="text-xs text-gray-900 mt-1">1er paiement</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        2ème Versement *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={formData.deuxieme_versement || ""}
                          onChange={(e) => setFormData({ ...formData, deuxieme_versement: parseInt(e.target.value) || 0 })}
                          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                          min="0"
                          step="10000"
                          required
                          placeholder="Ex: 2100000"
                        />
                      </div>
                      <p className="text-xs text-gray-900 mt-1">2ème paiement</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        3ème Versement *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={formData.troisieme_versement || ""}
                          onChange={(e) => setFormData({ ...formData, troisieme_versement: parseInt(e.target.value) || 0 })}
                          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                          min="0"
                          step="10000"
                          required
                          placeholder="Ex: 1000000"
                        />
                      </div>
                      <p className="text-xs text-gray-900 mt-1">3ème paiement</p>
                    </div>
                  </div>

                  {/* Affichage du total */}
                  <div className="mt-4 p-3 bg-white rounded-lg border border-blue-300 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">Total des versements</span>
                      <span className="text-xs text-gray-900">
                        ({formData.premier_versement?.toLocaleString() || 0} + {formData.deuxieme_versement?.toLocaleString() || 0} + {formData.troisieme_versement?.toLocaleString() || 0})
                      </span>
                    </div>
                    <span className={`font-bold text-lg ${formData.total_versement === formData.frais_inscription ? 'text-green-600' : 'text-red-600'}`}>
                      {formData.total_versement?.toLocaleString() || 0} GNF
                    </span>
                  </div>

                  {/* Message d'alerte si le total ne correspond pas */}
                  {formData.total_versement > 0 && formData.frais_inscription > 0 &&
                    formData.total_versement !== formData.frais_inscription && (
                      <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2 text-sm text-yellow-800">
                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                        <span>
                          Le total des versements ({formData.total_versement.toLocaleString()} GNF)
                          ne correspond pas aux frais de scolarité ({formData.frais_inscription.toLocaleString()} GNF)
                        </span>
                      </div>
                    )}

                  <p className="text-xs text-gray-900 mt-2">
                    Ces montants seront appliqués à toutes les pré-inscriptions de cette classe
                  </p>
                </div>
              </div>
              {/* Plan de paiement pour les RÉINSCRIPTIONS */}
              <div className="border-t pt-4 mt-4">
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-semibold text-gray-900">Plan de paiement reinscription</h3>
                </div>

                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-lg border border-indigo-200">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        1er Versement *
                      </label>
                      <input
                        type="number"
                        value={formData.reinscription_premier_versement || ""}
                        onChange={(e) => setFormData({ ...formData, reinscription_premier_versement: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-black"
                        min="0"
                        step="10000"
                        placeholder="Ex: 2600000"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        2ème Versement *
                      </label>
                      <input
                        type="number"
                        value={formData.reinscription_deuxieme_versement || ""}
                        onChange={(e) => setFormData({ ...formData, reinscription_deuxieme_versement: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-black"
                        min="0"
                        step="10000"
                        placeholder="Ex: 2100000"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-1">
                        3ème Versement *
                      </label>
                      <input
                        type="number"
                        value={formData.reinscription_troisieme_versement || ""}
                        onChange={(e) => setFormData({ ...formData, reinscription_troisieme_versement: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-black"
                        min="0"
                        step="10000"
                        placeholder="Ex: 1000000"
                      />
                    </div>
                  </div>

                  {/* Affichage du total réinscription */}
                  <div className="mt-4 p-3 bg-white rounded-lg border border-indigo-300 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">Total réinscription</span>
                      <span className="text-xs text-gray-900">
                        ({formData.reinscription_premier_versement?.toLocaleString() || 0} + {formData.reinscription_deuxieme_versement?.toLocaleString() || 0} + {formData.reinscription_troisieme_versement?.toLocaleString() || 0})
                      </span>
                    </div>
                    <span className="font-bold text-lg text-indigo-600">
                      {formData.reinscription_total_versement?.toLocaleString() || 0} GNF
                    </span>
                  </div>

                  <p className="text-xs text-gray-900 mt-2">
                    Ces montants seront appliqués à toutes les réinscriptions de cette classe
                  </p>
                </div>
              </div>

              {/* Boutons d'action */}
              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2"
                >
                  {editingClasse ? (
                    <>
                      <Edit className="w-4 h-4" />
                      Modifier la classe
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Créer la classe
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingClasse(null);
                  }}
                  className="flex-1 border rounded-lg py-2 hover:bg-gray-50 text-black transition"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}