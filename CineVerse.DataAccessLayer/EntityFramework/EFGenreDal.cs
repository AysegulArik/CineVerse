using CineVerse.DataAccessLayer.Abstract;
using CineVerse.DataAccessLayer.Context;
using CineVerse.DataAccessLayer.Repositories;
using CineVerse.EntityLayer.Entities;

namespace CineVerse.DataAccessLayer.EntityFramework
{
    public class EFGenreDal : GenericRepository<Genre>, IGenreDal
    {
        public EFGenreDal(CineverseContext context) : base(context)
        {
        }
    }
}
