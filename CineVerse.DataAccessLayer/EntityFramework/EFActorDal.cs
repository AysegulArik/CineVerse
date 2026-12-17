using CineVerse.DataAccessLayer.Abstract;
using CineVerse.DataAccessLayer.Context;
using CineVerse.DataAccessLayer.Repositories;
using CineVerse.EntityLayer.Entities;

namespace CineVerse.DataAccessLayer.EntityFramework
{
    public class EFActorDal : GenericRepository<Actor>, IActorDal
    {
        public EFActorDal(CineverseContext context) : base(context)
        {

        }
    }
}
