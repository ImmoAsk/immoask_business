/** Fields of a `RentPayment`: one month of a lease's rent. */
const RENT_PAYMENT_FIELDS = `
  month
  year
  due_date
  montant
  statut
  contrat {
    id
    montant_final
    locataire {
      id
      name
      phone
    }
    contrat_gestion {
      id
      numero_contrat
    }
  }
  propriete {
    id
    titre
    nuo
    categorie_propriete {
      denomination
    }
    quartier {
      denomination
    }
    ville {
      denomination
    }
  }
`;

/** Monthly rents of one owner's leases, paid or not (`status`, see RENT_PAYMENT_STATUS_VALUES). */
export const GET_RENT_PAYMENTS_BY_OWNER_QUERY = `
  query GetRentPaymentsByOwner($proprietaire_id: ID!, $status: String!) {
    getRentPaymentsByOwner(proprietaire_id: $proprietaire_id, status: $status) {${RENT_PAYMENT_FIELDS}}
  }
`;

/** Monthly rents of every lease, paid or not (`status`, see RENT_PAYMENT_STATUS_VALUES). For the super admin. */
export const GET_RENT_PAYMENTS_BY_ADMIN_QUERY = `
  query GetRentPaymentsByAdmin($status: String!) {
    getRentPaymentsByAdmin(status: $status) {${RENT_PAYMENT_FIELDS}}
  }
`;
