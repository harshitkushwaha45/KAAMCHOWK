import { useEffect, useState } from 'react';
import { api } from '../services/api';

export function useCatalogData() {
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/categories'), api.get('/locations/cities')])
      .then(([catRes, locRes]) => {
        if (!active) return;
        setCategories(catRes.data.categories || []);
        setCities(locRes.data.cities || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { categories, cities, loading };
}
