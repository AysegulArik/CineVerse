using CineVerse.BusinessLayer.Abstract;
using CineVerse.DataAccessLayer.Abstract;
using CineVerse.DataAccessLayer.EntityFramework;
using CineVerse.EntityLayer.Entities;
using System;
using System.Collections.Generic;
using System.Text;

namespace CineVerse.BusinessLayer.Concrete
{
    public class ActorManager : IActorService
    {
        private readonly IActorDal _actordal;

        public ActorManager(IActorDal actordal)
        {
            _actordal = actordal;
        }

        public void TDelete(Actor entity)
        {
            if(entity != null)
            { 
                _actordal.Delete(entity);
            }
            else 
            {
                //Uyarı mesajı veya hata fırlatma işlemi yapılabilir
            }


        }

        public List<Actor> TGetAll()
        {
          return _actordal.GetAll();
        }

        public Actor TGetById(int id)
        {
            if(id > 0)
            {
                return _actordal.GetById(id);
            }
            else
            {
                //Uyarı mesajı veya hata fırlatma işlemi yapılabilir
                return null;
            }
        }

        public void TInsert(Actor entity)
        {
            if(entity.ActorName != null && entity.ActorName.Length>5 && entity.ActorBirthPlace != null && entity.ActorNationality !=null)
            {
                _actordal.Insert(entity);
            }
            else
            {
                //Uyarı mesajı veya hata fırlatma işlemi yapılabilir
            }
        }

        public void TUpdate(Actor entity)
        {
            if (entity == null)
            {
                // Oyuncu bilgileri boş olamaz.
            }
            else if (entity.ActorId <= 0)
            {
                // Geçersiz oyuncu ID değeri.
            }
            else if (_actordal.GetById(entity.ActorId) == null)
            {
                // Güncellenecek oyuncu bulunamadı.
            }
            else if (string.IsNullOrWhiteSpace(entity.ActorName))
            {
                // Oyuncu adı boş olamaz.
            }
            else if (entity.ActorName.Length < 2 ||
                     entity.ActorName.Length > 50)
            {
                // Oyuncu adı 2-50 karakter arasında olmalıdır.
            }
            else if (string.IsNullOrWhiteSpace(entity.ActorSurname))
            {
                // Oyuncu soyadı boş olamaz.
            }
            else if (entity.ActorSurname.Length > 50)
            {
                // Oyuncu soyadı 50 karakteri geçemez.
            }
            else if (entity.ActorBirthDate > DateTime.Today)
            {
                // Doğum tarihi gelecekte olamaz.
            }
            else if (string.IsNullOrWhiteSpace(entity.ActorBirthPlace))
            {
                // Doğum yeri boş olamaz.
            }
            else if (string.IsNullOrWhiteSpace(entity.ActorNationality))
            {
                // Uyruk bilgisi boş olamaz.
            }
            else if (entity.ActorBiography != null &&
                     entity.ActorBiography.Length > 2000)
            {
                // Biyografi 2000 karakteri geçemez.
            }
            else if (!string.IsNullOrWhiteSpace(entity.ActorImageUrl) &&
                     (!Uri.TryCreate(entity.ActorImageUrl,
                         UriKind.Absolute, out var uri) ||
                      (uri.Scheme != Uri.UriSchemeHttp &&
                       uri.Scheme != Uri.UriSchemeHttps)))
            {
                // Geçersiz görsel adresi.
            }
            else
            {
                _actordal.Update(entity);
            }
        }


    }
}
